'use strict';
let activeProfile='Personal',eventName='Christmas',installEvent=null;
const spaces=new Map();
function seenFor(p,event=eventName){
  const k=Season.eventId(event);
  return p.occasions?.[k]||''
}
function setState(d,state){
  const p=person(d.id);
  const k=d.period||Season.eventId(data.preset);
  d.period=k;d.state=state;
  p.occasions=p.occasions||{};
  if(['Done','Scheduled'].includes(state))p.occasions[k]=state;
  else delete p.occasions[k]
}
function hasUnsaved(){return dirty||[...spaces.values()].some(x=>x.dirty)}
function switchProfile(){
  if(demo){notify('Exit the sample before switching profiles.');return}
  spaces.set(activeProfile,{data,dirty,eventName});
  activeProfile=activeProfile==='Personal'?'Business':'Personal';
  const old=spaces.get(activeProfile);spaces.delete(activeProfile);start();
  if(old){data=old.data;dirty=old.dirty;eventName=old.eventName}
  closePop();go('people');notify(activeProfile+' workspace · check the actual WhatsApp account before sending.')
}
const quickQueries=[
  ['Family & friends','family and friends'],
  ['Top 10','top 10 closest contacts'],
  ['Reconnect','people I was close to earlier this year but havent spoken to in 3 months'],
  ['They start','people who message me first'],
  ['Recent chats','people I spoke to in the last 30 days'],
  ['Still to greet','everyone not yet greeted'],
  ['Personal only','everyone not yet greeted except vendors and work'],
  ['Catch up','friends I haven’t spoken to in 90 days'],
  ['Work','colleagues'],
  ['Birthdays','birthdays in the next 14 days']
];
function campaign(){
  const done=data.people.filter(p=>!p.mute&&seenFor(p)).length;
  return `<section class="campaign">
    <div class="seasonArt" aria-hidden="true">${art}</div>
    <div class="intro"><div class="eyebrow">${demo?'Fictional sample':activeProfile+' · Circles V4'} &nbsp; / &nbsp; ${esc(Season.eventId(eventName).split('-').pop())}</div>
    <h2>${eventName==='Christmas'?'Christmas greetings':'New Year greetings'}</h2>
    <p>${data.people.length?asNum(done)+' marked done or scheduled · '+asNum(data.people.filter(p=>!p.mute&&!seenFor(p)).length)+' still to greet':'Choose a connection, review suggestions and write a personal message for each circle.'}</p>
    <div class="actions">${data.people.length?btn('holiday','Review greetings','draft','festive'):btn('setup','Get started','arrow','festive')+btn('sample','Try sample list','people','clearWhite')+btn('restore','Open saved file','lock','clearWhite')}
    ${btn('event',eventName==='Christmas'?'New Year →':'Christmas →','','clearWhite')}</div></div></section>`
}
function searchBox(){
  return `<section class="smart"><div class="row sep"><div class="inline"><h3>Find people</h3>${btn('examples','Try a query','','small ghost')}</div><div class="actions">${btn('queries','Saved lists'+(data.queries.length?' ('+data.queries.length+')':''),'save','small ghost')+btn('export','Excel','down','small ghost')}</div></div>
  <form id="smartForm"><input id="smart" autocomplete="off" aria-label="Describe your audience" placeholder="Family and friends I spoke to in the last 30 days" value="${esc(f.words||'')}"><button class="primary">${icon('search')}Find</button></form>
  <div class="shortcuts">${quickQueries.map(([label],i)=>btn('quick',label,'','small',`data-i="${i}"`)).join('')}</div>
  <div id="parseError" role="alert"></div></section>`
}
function applyWords(input){
  try{
    const parsed=Season.parse(input);
    if(parsed.event&&['Christmas','New Year'].includes(parsed.event))eventName=parsed.event;
    f={...defaults(),status:'ready',sort:parsed.rank?'score':'default',smart:parsed,words:input};
    chosen.clear();limit=80;peopleView();
    $('#filters').scrollIntoView({block:'nearest'})
  }catch(e){
    f.invalid=true;chosen.clear();list();
    $('#parseError').textContent=e.message+' Try another query or reset filters.'
  }
}
function filterLabel(){
  const labels=[...(f.smart?.tags||[])];
  if(f.smart?.pending||f.smart?.completed)labels.push(eventName);
  return labels.map(t=>`<span class="pill c3">${esc(t)}</span>`).join('')
}
function sortPeople(rows,now){
  const sort=f.sort||'default';
  if(sort==='recent')rows.sort((a,b)=>(b.activity?.last||'').localeCompare(a.activity?.last||''));
  if(sort==='name')rows.sort((a,b)=>a.name.localeCompare(b.name));
  if(sort==='volume')rows.sort((a,b)=>(b.activity?.count||0)-(a.activity?.count||0));
  if(sort==='birthday')rows.sort((a,b)=>stats(a,now).until-stats(b,now).until);
  if(sort==='score'){
    const scores=new Map(rows.map(p=>[p,Signals.metrics(p.activity,now).score??-1]));
    rows.sort((a,b)=>scores.get(b)-scores.get(a))
  }
  return f.smart?.limit?rows.slice(0,f.smart.limit):rows
}
function audience(){
  const ev=f.smart?.birth||['today','week','fortnight','month'].includes(f.birth)?'Birthday':eventName;
  const total=(chosen.size?available():matches()).filter(p=>!p.mute&&!seenFor(p,ev));
  if(!total.length){notify('No eligible people left in this view. Check your filters.');return}
  compose(total,ev)
}
let editing;
function composer(people,preset){
  if(!people.length){notify('Choose at least one eligible person.');return}
  const event=preset||eventName;
  editing={people,templates:{},event};
  modal.classList.add('wide');
  popup('Review greetings',`<p>One private draft per number. Check names and any suggested circles before continuing.</p>
    <div class="composer"><div>
    <label>Occasion${select('preset','Occasion',Object.fromEntries(Object.keys(presets).map(k=>[k,k])),event)}</label>
    <label class="check"><input type="checkbox" id="tailored" ${Season.greetings[event]?'checked':''}>Different message for each circle</label>
    <label id="groupLabel">Edit message for${select('forGroup','Edit message for',Object.fromEntries([...new Set(people.map(p=>p.group))].map(g=>[g,g])),people[0].group)}</label>
    ${writingControls()}<label>Message<textarea id="body" rows="5" maxlength="1000"></textarea></label>
    <small>Use {first}, {name} or {year}. Greeting names override first names.</small>
    <div id="example" class="bubble"></div></div>
    <div><div class="row sep"><h3 id="recipients"></h3>${btn('skipGreeted','Remove repeats','','small')}</div>
    <p id="repeatCount" class="note"></p><div id="recipientList" class="review"></div>
    <div class="row">${btn('generate','Create drafts','arrow','primary')}</div>
    <p class="note">You’ll open WhatsApp for each recipient and tap Send there. Circles can’t confirm delivery.</p></div></div>`);
  function update(){editing.event=$('#preset').value;$('#tailored').checked=!!Season.greetings[editing.event];$('#tailored').disabled=!Season.greetings[editing.event];editing.templates={};refreshComposer(true)}
  $('#preset').onchange=update;
  $('#tailored').onchange=()=>refreshComposer(false);
  $('#forGroup').onchange=()=>refreshComposer(false);
  $('#body').oninput=e=>{editing.templates[templateKey()] = e.target.value;previewMessage()};
  $('#recipientList').onchange=()=>previewMessage();
  update();bindWriter()
}
function templateKey(g=$('#forGroup').value){return $('#tailored').checked?g:'all'}
function templateFor(g){
  const k=templateKey(g),book=Season.greetings[editing.event];
  return editing.templates[k]??(k==='all'?(data.templates?.[editing.event]?.all??presets[editing.event]):(data.templates?.[editing.event]?.[k]??book?.[k]??book?.other??presets[editing.event]))
}
function refreshComposer(rebuild){
  const {people,event}=editing;
  if(rebuild){
    const selected=new Set();
    $('#recipientList').innerHTML=people.map(p=>{
      const state=seenFor(p,event);
      const alias=p.name.toLowerCase().trim();
      const dup=selected.has(alias)||p.multi;
      if(!state)selected.add(alias);
      return `<label class="check"><input type="checkbox" value="${p.id}" ${state||dup?'':'checked'}><span class="break">${esc(p.name)} · ${esc(p.group)}<small>${esc(p.phone)} ${dup?' · Check number':''} ${state?' · '+esc(state):''}</small></span></label>`
    }).join('');
    const repeats=people.filter(p=>seenFor(p,event)).length;
    $('#repeatCount').textContent=`${repeats} marked done or scheduled. Repeats and possible duplicate names start unchecked.`
  }
  $('#groupLabel').hidden=!$('#tailored').checked;
  $('#body').value=templateFor($('#forGroup').value);previewMessage()
}
function selectedDrafts(){
  const ids=new Set([...modal.querySelectorAll('#recipientList input:checked')].map(el=>el.value));
  return editing.people.filter(p=>ids.has(p.id)&&!p.mute)
}
function previewMessage(){
  const rows=selectedDrafts(),key=templateKey();
  const p=rows.find(p=>key==='all'||p.group===key);
  $('#recipients').textContent=rows.length+' selected';
  $('#example').textContent=p?Season.message(templateFor(p.group),p,editing.event):'No recipients selected for this message.'
}
function generateDrafts(){
  const rows=selectedDrafts(),ev=editing.event;
  if(!rows.length)throw Error('Choose at least one recipient.');
  const period=Season.eventId(ev);
  const ds=rows.map(p=>({id:p.id,msg:Season.message(templateFor(p.group),p,ev),state:'Ready',period,event:ev}));
  if(ds.some(d=>!d.msg))throw Error('Write a greeting for every selected circle.');
  if(rows.some(p=>seenFor(p,ev))&&!confirm('Some people already have a completed or scheduled greeting for this occasion. Create another draft for them?'))return;
  const ids=new Set(ds.map(d=>d.id));
  if(data.drafts.some(d=>ids.has(d.id)&&d.state==='Ready')&&!confirm('Replace the unfinished drafts for these numbers? Drafts for other people will stay.'))return;
  data.templates=data.templates||{};data.templates[ev]={...data.templates[ev],...editing.templates};
  data.preset=ev;data.body=templateFor(rows[0].group);
  data.drafts=[...ds,...data.drafts.filter(d=>!ids.has(d.id))];
  chosen.clear();index=0;change();closePop();go('drafts')
}
function charts(){
  const all=data.people,total=all.length,contacts=all.filter(p=>!p.mute),now=today();
  function bars(titles,fn,kind){
    return titles.map(label=>{
      const n=all.filter(p=>fn(p)===label).length;
      return `<button type="button" class="barLine" data-action="chart" data-kind="${kind}" data-value="${esc(label)}" ${n?'':'disabled'}><span>${esc(label)}</span><progress max="${total||1}" value="${n}"></progress><b>${asNum(n)}</b></button>`
    }).join('')
  }
  main.innerHTML=heading('Insights','Select a bar to see the people behind it.',btn('people','People','people'))+
    `<div class="metrics"><div><b>${asNum(total)}</b>Contacts</div><div><b>${asNum(all.reduce((n,p)=>n+(p.activity?.count||0),0))}</b>Chat records</div><div><b>${asNum(contacts.filter(p=>!seenFor(p)).length)}</b>Left for ${eventName}</div></div>
    <div class="split"><section class="card"><h2>Your circles</h2><p>Each phone number has one circle.</p>${bars(groups,p=>p.group,'group')}</section>
    <section class="card"><h2>Conversation patterns</h2><p>Based on available activity. One-sided and dormant take priority.</p>${bars(patterns,p=>Bulk.pattern(p.activity,now),'activity')}</section></div>
    <div class="card ledger"><h2>${eventName} progress</h2><p>Manual labels for eligible contacts. No read receipts are collected.</p>
    ${bars(['Done','Scheduled','Remaining','Excluded'],p=>p.mute?'Excluded':seenFor(p)||'Remaining','ledger')}</div>`
}
function prefs(){
  const current=document.documentElement.dataset;
  popup('Workspace & display',`<h3>${activeProfile} profile</h3><p>Separate contacts, drafts and saved lists in this tab. Save each profile before closing. Switching profiles does not switch the sending account in WhatsApp.</p>
  ${btn('profile','Switch to '+(activeProfile==='Personal'?'Business':'Personal')+(spaces.get(activeProfile==='Personal'?'Business':'Personal')?.dirty?' · unsaved':''),'people','primary',demo?'disabled':'')}
  <div class="grid"><label>Display${select('mode','Display',{light:'Light',dark:'Dark',system:'System'},current.mode)}</label>
  <label>Palette${select('palette','Palette',{pine:'Pine',indigo:'Indigo',berry:'Berry',ocean:'Ocean'},current.palette)}</label></div>
  <label>Typography${select('font','Typography',{sans:'Modern sans',classic:'Classic serif',round:'Rounded',mono:'Monospace'},current.font)}</label>
  <p class="note">Only appearance preferences are remembered automatically.</p>
  ${installEvent?btn('install','Install Circles','down'):'<p class="note">To install, use the browser’s Install app option, or Share → Add to Home Screen on iPhone.</p>'}`);
  for(const k of ['mode','palette','font'])$('#'+k).onchange=e=>{current[k]=e.target.value;applyMode();try{localStorage.setItem('circles.'+k,current[k])}catch{}}
}
function applyMode(){
  const mode=document.documentElement.dataset.mode;
  document.documentElement.classList.toggle('night',mode==='dark'||mode==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)
}
function setupV3(){
  for(const [k,v] of Object.entries({mode:'light',palette:'pine',font:'sans'})){
    let choice=v;try{choice=localStorage.getItem('circles.'+k)||v}catch{}
    document.documentElement.dataset[k]=choice
  }
  applyMode();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyMode);
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
  if(!desktop&&location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
function downloadExcel(){
  const rows=chosen.size?available():matches();
  if(!rows.length){notify('No rows to export.');return}
  if(!confirm(`Export ${rows.length} ${chosen.size?'selected':'matching'} contacts to an unencrypted Excel file? Names, phone numbers, labels and activity are included. Keep it private.`))return;
  const values=rows.map(p=>[p.name,p.phone,p.group,p.b||'',p.mute?'Excluded':'Eligible',Bulk.pattern(p.activity),p.activity?.first||'',p.activity?.last||'',p.activity?.count??'',p.activity?.sent??'',p.activity?.received??'',stats(p).days,seenFor(p)||'']);
  download(makeExcel([['Name','Phone','Circle','Birthday (MM-DD)','Status','Activity','First date','Last date','Total','Sent','Received','Days in 90',eventName],...values]),'Circles-'+activeProfile+'-'+today()+'.xlsx')
}
