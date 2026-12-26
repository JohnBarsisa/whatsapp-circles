'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('./docs/signals.js'),Q=require('./docs/season.js'),B=require('./docs/bulk.js'),{gateway}=require('./cloud.cjs');
const now='2026-12-26',to='+447700900123';
function file(name){return fs.readFileSync('docs/'+name+'.js','utf8')}
test('Every shipped prompt parses and rankings require data',()=>{
  const ctx={};vm.runInNewContext(file('guide')+'\nthis.samples=questions',ctx);
  for(const [,phrase] of ctx.samples)assert.doesNotThrow(()=>Q.parse(phrase),phrase);
  const top=Q.parse('Top 5 friends I talk to the most');
  assert.equal(top.limit,5);assert.ok(top.rank);
  assert.equal(Q.matches({group:'Friends'},top,now),false);
  assert.throws(()=>Q.parse('everyone except strangers from my old school'));
  assert.equal(Q.parse('family I haven’t wished a happy new year').pending,true)
});
test('Reconnect query combines historical evidence, recency, exclusions and holiday status',()=>{
  const q=Q.parse("Show me everyone I was close to earlier this year but haven't spoken to in the last three months. Exclude business contacts, vendors and anyone I've already wished Merry Christmas.");
  assert.ok(q.pending);assert.equal(q.event,'Christmas');assert.equal(q.span,90);
  const activity={days:[],count:130,last:'2026-06-20',months:{'2026-06':{days:16,mine:6,theirs:10}}};
  assert.ok(Q.matches({activity,group:'Family'},q,now));
  for(const group of ['Work','Vendors'])assert.ok(!Q.matches({activity,group},q,now));
  assert.ok(!Q.matches({activity:{...activity,months:{}}},q,now));
  assert.ok(!Q.matches({activity:{...activity,last:'2026-12-20'}},q,now));
  assert.equal(Q.parse('everyone except people I already greeted').pending,true)
});
test('Starter uses earliest timestamp regardless of file order and ignores ties and missing times',async()=>{
  assert.equal(S.time('24/12/26 12:01 AM'),60);assert.equal(S.time('24/12/26 2:01 PM'),50460);
  const text='Chat,Phone,Date,Direction\n'+['21 15:30,Out','21 10:00,In','22 12:00,In','23 07:00,Out','24 15:00,Out','24 15:00,In','25,Out'].map(x=>'Friend,'+to+',2026-12-'+x).join('\n');
  const row=(await B.readCSV([new File([text],'test.csv')],{now})).entries[0];
  assert.deepEqual(row.activity.months['2026-12'],{days:5,mine:1,theirs:2});
  assert.ok(!row.activity.markers);assert.ok(Q.matches(row,Q.parse('people who usually message me first'),now));
  assert.ok(!Q.matches(row,Q.parse('people I text first'),now))
});
test('Scoring is bounded and high activity never overrides a clear work name',()=>{
  const a={last:now,days:Array.from({length:26},(_,i)=>'2026-12-'+String(i+1).padStart(2,'0')),sent:1000,received:1000,count:2000};
  assert.equal(S.metrics(null,now).score,null);assert.equal(S.metrics(a,now).score,100);
  assert.equal(B.suggest('Kai',a,now).group,'Close friends');
  assert.equal(B.suggest('Kai Office',a,now).group,'Work');
  assert.equal(Q.matches({activity:a},Q.parse('score over 85'),now),true)
});
test('One-click refresh reuses only its directory handle and checks permission again',async()=>{
  const ctx={window:{showDirectoryPicker:()=>assert.fail('should reuse')},normal:x=>x};
  vm.runInNewContext(file('folder'),ctx);
  const dir={requestPermission:async()=> 'granted'};
  ctx.findBackup=async d=>{assert.equal(d,dir);return {size:1}};
  ctx.readSnapshot=async()=>({entries:[{phone:to}]});
  assert.equal((await ctx.browserBackup('refresh',{isConnected:true},{dir})).entries[0].phone,to);
  dir.requestPermission=async()=> 'denied';
  await assert.rejects(ctx.browserBackup('refresh',{isConnected:true},{dir}),/expired/)
});
test('Optional writing styles keep placeholders and support reconnecting',()=>{
  const ctx={};vm.runInNewContext(file('writing'),ctx);
  const body=ctx.localGreeting('New Year','catchup','Friends');
  assert.match(Q.message(body,{name:'Tomi'},'New Year',now),/Happy New Year, Tomi!.*catch up/)
});
test('Cloud API uses a verified template, blocks changes, opt-in gaps, attempts and leaks',async()=>{
  const env={CIRCLES_META_TOKEN:'fictional',CIRCLES_GRAPH_VERSION:'v20.0',CIRCLES_WABA_ID:'99999',CIRCLES_PHONE_ID:'11111',CIRCLES_TEMPLATE:'test',CIRCLES_LANGUAGE:'en'};
  let text='Happy New Year {{1}}',status='APPROVED';const calls=[];
  const api=gateway(env,async(url,opts)=>{
    assert.ok(url.startsWith('https://graph.facebook.com/'));
    if(opts.body){calls.push(JSON.parse(opts.body));return {ok:true,json:async()=>({messages:[{id:'fixture'}]})}}
    const data=url.includes('phone_numbers')?[{id:'11111',display_phone_number:'Fictional sender'}]:[{name:'test',language:'en',category:'MARKETING',status,components:[{type:'BODY',text}]}];
    return {ok:true,json:async()=>({data})}
  });
  const preview=await api({action:'preview'});
  assert.ok(preview.revision);assert.doesNotMatch(JSON.stringify(preview),/fictional/);
  const input={action:'submit',approved:true,revision:preview.revision,to,first:'Tomi',occasion:'New Year',consent:'Form, 2026-12-24'};
  for(const bad of [{consent:''},{approved:false},{to:'bad'},{revision:'wrong'}])assert.ok((await api({...input,...bad})).error);
  status='PAUSED';assert.ok((await api(input)).error);status='APPROVED';
  text='Changed';assert.ok((await api(input)).error);text=preview.text;
  assert.equal(calls.length,0);assert.ok((await api(input)).accepted);assert.ok((await api(input)).error);
  assert.equal(calls.length,1);assert.equal(calls[0].template.components[0].parameters[0].text,'Tomi');
  assert.ok((await gateway({})({action:'preview'})).error)
});
test('Time and permission checks stop stale, opted-out, changed and already greeted jobs',()=>{
  const ctx={desktop:false,Season:Q};
  vm.runInNewContext(file('business'),ctx);
  const p={id:'1',phone:to,name:'Tomi'},j={p,to,at:10,first:'Tomi',owner:{people:[p]},period:'New Year-2027',occasion:'New Year'};
  assert.ok(ctx.canRun(j,10));assert.ok(!ctx.canRun(j,200001));
  p.mute=true;assert.ok(!ctx.canRun(j,10));p.mute=false;p.phone='changed';assert.ok(!ctx.canRun(j,10));p.phone=to;p.occasions={[j.period]:'Done'};assert.ok(!ctx.canRun(j,10))
});
test('Dashboard scripts load together without conflicting declarations',()=>{
  const list=Array.from(fs.readFileSync('docs/index.html','utf8').matchAll(/script src="(.*?)\.js"/g),m=>m[1]);
  new vm.Script(list.map(file).join('\n;\n'))
});
