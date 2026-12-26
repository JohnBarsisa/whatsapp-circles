'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const Bulk=require('./docs/bulk.js'),{extract}=require('./backup.cjs'),{launch}=require('./desktop.cjs');
const {pack,unpack}=require('./docs/core.js');
const now='2026-12-25',num='+447700900123';
const header='Chat Session,Message Date,Sent Date,Type,Sender ID,Sender Name,Status,Forwarded,Text,Message ID\r\n';
const csv=header+'Mum,24/12/2026 12:30,,Incoming,'+num+',Mum,Read,No,"very private,\nextra ""line""",m01\r\nMum,25/12/2026 01:00,,Outgoing,,,Read,No,sample,m02\r\n';
const file=(src,name='example.csv')=>new File([src],name);
test('iMazing CSV with embedded quotes, commas and line breaks discards text',async()=>{
  const res=await Bulk.readCSV([file(csv)],{now});
  assert.equal(res.entries.length,1);assert.equal(res.entries[0].phone,num);
  assert.deepEqual(res.entries[0].activity,{count:2,sent:1,received:1,days:['2026-12-24',now],months:{'2026-12':{days:2,mine:1,theirs:1}},first:'2026-12-24',last:now});
  assert.equal(JSON.stringify(res).includes('very private'),false);
  const [r]=Bulk.prepare(res,[],now);assert.equal(r.selected,false);assert.equal(r.group,'Close family')
});
test('stream parser accepts a split at any character',()=>{
  const rows=[],p=Bulk.parser(',',x=>rows.push(x));for(const c of csv)p.feed(c);p.end();
  assert.equal(rows.length,3);assert.match(rows[1][8],/extra "line"/)
});
test('UTF-16LE and semicolon exports, US dates and different chats',async()=>{
  const raw='Chat;Phone;Date;Direction\nWork;07700900124;12/20/26;In';
  const res=await Bulk.readCSV([file(csv),file(Buffer.from('\ufeff'+raw,'utf16le'),'b.csv')],{now,order:'MDY',region:'GB'});
  assert.equal(res.entries.length,1);assert.equal(res.counts.invalid,2);assert.equal(res.entries[0].phone,'+447700900124')
});
test('multiple CSVs in one session, ID duplicates and groups',async()=>{
  const res=await Bulk.readCSV([file(csv),file(csv+'Team,25/12/26,,Incoming,+447700900222,A,,,,a\nTeam,25/12/26,,Incoming,+447700900223,B,,,,b\n','second.csv'),file('Chat,Phone,Date,Direction\nShop,+447700900199,2026-12-06,Out','third.csv')],{now});
  assert.equal(res.entries.length,2);assert.equal(res.counts.duplicates,2);assert.equal(res.counts.groups,1);
  assert.equal(res.entries[0].activity.count,2);
  await assert.rejects(Bulk.readCSV([file('bad,header\nA,B')]),/headers/);
  const duplicate=file(csv);await assert.rejects(Bulk.readCSV([duplicate,duplicate]),/Duplicate/);
  await assert.rejects(Bulk.readCSV([file(csv+'"broken')]),/Incomplete/);
});
test('repeat imports replace totals and preserve manual labels, exclusions and birthdays',async()=>{
  const result=await Bulk.readCSV([file(csv)],{now});
  const people=[{name:'Mum',phone:num,nick:'Mother',mute:true,id:'unchanged',group:'Family',b:'01-07'}];
  const rows=Bulk.prepare(result,people,now);assert.equal(rows[0].selected,true);
  const once=Bulk.merge(people,rows),twice=Bulk.merge(once,Bulk.prepare(result,once,now));
  assert.deepEqual(twice,once);assert.equal(once[0].group,'Family');assert.equal(once[0].mute,true);
  assert.equal(once[0].b,'01-07');assert.equal(once[0].activity.count,2);
  assert.deepEqual(await unpack(await pack(once,'testing sample passphrase'),'testing sample passphrase'),once)
});
test('labels reflect evidence and distinguish inactivity from relationship',()=>{
  const t={last:now,days:Array.from({length:20},(_,i)=>'2026-12-'+String(i+1).padStart(2,'0')),count:80,received:34,sent:46};
  assert.equal(Bulk.pattern(t,now),'Frequent');
  assert.equal(Bulk.suggest('Alex',t,now).group,'Friends');
  assert.equal(Bulk.suggest('Alex Office',t,now).group,'Work');
  assert.equal(Bulk.suggest('Alex Mechanic',t,now).group,'Vendors');
  assert.equal(Bulk.pattern({...t,sent:1},now),'One-sided');
  assert.equal(Bulk.pattern({...t,last:'2025-05-01'},now),'Dormant');
  assert.equal(Bulk.suggest('Dad',{...t,last:'2025-05-01'},now).group,'Close family')
});
function example(t){
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'circles-test-'));
  t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
  const index=path.join(folder,'Manifest.db'),fid='ab'.repeat(20);
  fs.mkdirSync(path.join(folder,'ab'));
  const target=path.join(folder,'ab',fid);
  const file=new DatabaseSync(index);
  file.exec(`CREATE TABLE Files(fileID TEXT,domain TEXT,relativePath TEXT);
    INSERT INTO Files VALUES('${fid}','AppDomainGroup-group.net.whatsapp.WhatsApp.shared','ChatStorage.sqlite');`);file.close();
  const db=new DatabaseSync(target);
  db.exec(`CREATE TABLE ZWACHATSESSION(Z_PK INTEGER,ZCONTACTJID TEXT,ZPARTNERNAME TEXT);
    CREATE TABLE ZWAMESSAGE(ZCHATSESSION INTEGER,ZMESSAGEDATE REAL,ZISFROMME INTEGER,ZTEXT TEXT);
    INSERT INTO ZWACHATSESSION VALUES(1,'447700900123@s.whatsapp.net','Mum'),(2,'123@g.us','Team'),(3,'998877665544@lid','Unknown');
    INSERT INTO ZWAMESSAGE VALUES(1,${Date.parse('2026-12-24T23:22Z')/1000-978307200},0,'do not retain'),(2,800000000,0,'hidden'),(3,800000000,1,'hidden');`);
  db.close();return {index,target}
}
test('complete Apple-style backup folder, Lagos date rollover, opaque identifiers never become phone numbers',t=>{
  const {index,target}=example(t),before=fs.readFileSync(target);
  const r=extract(index,now);assert.deepEqual(fs.readFileSync(target),before);
  assert.equal(r.counts.groups,1);assert.equal(r.entries[0].activity.last,now);
  assert.equal(r.entries[0].phone,num);assert.equal(r.entries[1].phone,'');assert.equal(r.entries.length,2);
  assert.equal(JSON.stringify(r).includes('do not retain'),false);
  const rows=Bulk.prepare(r,[],now);assert.equal(rows.find(x=>x.name==='Unknown').selected,false);
  assert.equal(Bulk.merge([],rows).length,1)
});
test('encrypted or missing backups fail closed',t=>{
  const {index}=example(t);fs.writeFileSync(index,'Encrypted database');assert.throws(()=>extract(index),/Encrypted/);
  assert.throws(()=>extract('photo.jpg'),/Choose Manifest/);
});
test('desktop serves only allowlisted files, refuses cross-origin reads and uses the native selection result',async t=>{
  const {index}=example(t);let calls=0;
  const {server,url}=await launch(async()=>{calls++;return index});
  t.after(()=>server.close());const origin=new URL(url).origin;
  const page=await (await fetch(url)).text();assert.match(page,/circles-desktop/);
  assert.equal((await fetch(url+'desktop.cjs')).status,404);
  assert.equal((await fetch(origin+'/read-backup')).status,404);
  assert.equal((await fetch(url+'read-backup',{method:'POST',headers:{origin:'https://example.org','X-Circles':'local'}})).status,403);
  assert.equal(calls,0);
  const data=await (await fetch(url+'read-backup',{method:'POST',headers:{origin,'X-Circles':'local'}})).json();
  assert.equal(calls,1);assert.equal(data.entries.length,2)
});

test('batch across 1000 conversations and 30000 records retains totals', async()=>{
  const rows=['Chat,Phone,Date,Direction'];
  for(let i=0;i<30000;i++)rows.push('Test '+i%1000+',+1202555'+String(i%1000).padStart(4,'0')+',2026-12-22,'+(i<15000?'Incoming':'Outgoing'));
  const batch=await Bulk.readCSV([file(rows.join('\n'))],{now});
  const selected=Bulk.prepare(batch,[],now);
  assert.equal(selected.length,1000);assert.equal(Bulk.merge([],selected).length,1000);
  assert.equal(selected.reduce((n,x)=>n+x.activity.count,0),30000)
});
test('repeated numbers are flagged for review instead of silent merging',()=>{
  const base={phone:num,name:'Test',activity:{count:2,sent:1,received:1,days:[now],first:now,last:now}};
  const rows=Bulk.prepare({entries:[base,{...base,name:'Other name'}]},[],now);
  assert.ok(rows.every(r=>r.verify&&!r.selected));
  rows.forEach(r=>r.selected=true);assert.throws(()=>Bulk.merge([],rows),/Two selected/)
});
test('WAL-mode database stays unchanged without creating sidecar files in backup',t=>{
  const {index,target}=example(t);
  const db=new DatabaseSync(target);db.exec('PRAGMA journal_mode=WAL;');db.close();
  const before=fs.readdirSync(path.dirname(target));const data=extract(index,now);
  assert.equal(data.entries.length,2);assert.deepEqual(fs.readdirSync(path.dirname(target)),before);
});
