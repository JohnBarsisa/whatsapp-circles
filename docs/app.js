'use strict';
const $=s=>document.querySelector(s), main=$('#main'),modal=$('#modal');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
people:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M16 4a4 4 0 0 1 0 7 M17 14a5 5 0 0 1 5 5v2',
date:'M4 5h16q1 0 1 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 1-2 M7 3v4M17 3v4M3 10h18M8 15h2M14 15h2',
draft:'M4 5h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M3 7l9 7 9-7',
lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3M12 14v3',
plus:'M5 12h14M12 5v14',upload:'M12 16V3m-5 5 5-5 5 5 M4 15v5h16v-5',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6',edit:'M4 16l13-13 4 4-13 13-5 1z M14 6l4 4',close:'M6 6l12 12M6 18 18 6',arrow:'M3 12h17M14 6l6 6-6 6',save:'M6 3h12v18l-6-4-6 4z',down:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5'};
const icon=k=>k?`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`:'';
const art=`<svg class="art" viewBox="0 0 350 210" aria-hidden="true">
<path d="M4 162c38-76 70 8 48 18-28 12-10-97 56-72M272 143q72-48 62-20t-21-2q-3-26 32-48" fill="none" stroke="#22826c" stroke-width="2.5" stroke-dasharray="6 5"/>
<g transform="rotate(11 186 120)"><path d="M94 94l82-65q9-7 18 0l81 65v86H94Z" fill="#db623a"/>
<rect x="115" y="52" width="137" height="112" rx="7" fill="#fffdf2" transform="rotate(-20 180 100)"/>
<path d="M179 117c-60-22-24-63-3-38 10-37 57-12 3 38" fill="#f58056" transform="rotate(-17 179 93)"/>
<path d="M94 94l90 48 91-48v85H94Z" fill="#ffa478"/><path d="M94 179l80-54q10-6 20 0l81 54Z" fill="#f3895b"/>
</g><g transform="translate(89 61)">${Array.from({length:8},(_,i)=>`<ellipse cy="-21" rx="9.5" ry="17" transform="rotate(${45*i})" fill="#f8c84d"/>`).join('')}<circle r="15" fill="#164f43"/><path d="M-7 3Q0 12 7 3M-5-5v3M5-5v3" stroke="#fff" fill="none" stroke-width="2.4" stroke-linecap="round"/></g>
<path d="M283 23q0 29 25 29-25 1-25 27-1-27-26-27 26 0 26-29M58 104q0 16 15 16-15 1-15 16 0-15-15-16 15 0 15-16" fill="#116858"/><path d="M299 157q1 18 19 18-18 1-19 19-1-18-19-19 18 0 19-18" fill="#efb130"/></svg>`;
const btn=(a,t,i='',c='',d='')=>`<button type="button" data-action="${a}" class="${c}" ${d}>${icon(i)}${esc(t)}</button>`;
const opts=(o,v)=>Object.entries(o).map(([k,t])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(t)}</option>`).join('');
const select=(id,label,o,v)=>`<select id="${id}" aria-label="${label}">${opts(o,v)}</select>`;
const groupsObj=Object.fromEntries(groups.map(g=>[g,g]));
const id=()=>crypto.randomUUID();
const simple=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
const defaults=()=>({sort:"default",q:'',groups:[],activity:'any',birth:'any',status:'all'});
const presets={'Christmas':'Merry Christmas, {first}! Wishing you and your family a peaceful day filled with good food and laughter. 🎄','Birthday':'Happy birthday, {first}! I’m grateful for you and praying this new year brings you good health, joy and answered prayers. 🎂','New Year':'Happy New Year, {first}! Wishing you a wonderful year of growth, good health and great memories.','Check-in':'Hi {first}, you crossed my mind today. How have you been?','Custom':''};
let data,chosen,f,view,index,limit,dirty,demo,toastTimer;
function start(sample=false){
  eventName=today().slice(5)>'12-25'||today().slice(5)<='01-07'?'New Year':'Christmas';demo=sample;chosen=new Set();f=defaults();view='people';index=0;limit=80;dirty=false;
  data={profile:activeProfile,people:[],queries:[],drafts:[],preset:'Christmas',body:presets.Christmas};
  if(sample)data.people=['Amara Okafor','Daniel Bello','Tomi Adebayo','Grace Musa','Noah Lewis','Ada Eze','Maya Adams','Emeka Obi'].map((name,i)=>{
    let last=iso(Date.parse(today())-[1,4,16,122,0,5,90,23][i]*dayMs);
    return {id:id(),name,nick:'',phone:'Sample '+(i+1),group:groups[[0,2,3,4,1,5,6,3][i]],b:i===2?'':iso(Date.parse(today())+[4,0,30,100,9,64,120,230][i]*dayMs).slice(5),activity:i===2?null:{last,days:Array.from({length:i%2?4:15},(_,j)=>iso(Date.parse(last)-j*dayMs)),count:92},mute:false}
  });if(sample)demoActivity()
}
const person=k=>data.people.find(p=>p.id===k);
const available=()=>data.people.filter(p=>chosen.has(p.id)&&!p.mute);
function notify(t){let el=$('#toast');clearTimeout(toastTimer);el.textContent=t;el.hidden=false;toastTimer=setTimeout(()=>el.hidden=true,4600)}
function popup(title,body){
  modal.innerHTML=`<div class="row sep"><h2>${esc(title)}</h2>${btn('close','','close','ghost','aria-label="Close"')}</div><div>${body}</div><div role="alert" class="error" id="err"></div>`;
  if(!modal.open)modal.showModal()
}
function closePop(){editing=null;clearImport();modal.close();modal.replaceChildren()}
modal.oncancel=e=>{e.preventDefault();pending=null;activityPreview=null;closePop()};
function change(){dirty=!demo}
function render(){
  $('#prefs').textContent=activeProfile+' ▾';
  $('#nav').innerHTML=[['people','People','people'],['insights','Insights',''],['occasions','Occasions','date'],['drafts','Drafts'+(data.drafts.length?' · '+data.drafts.length:''),'draft']].map(([a,t,i])=>btn(a,t,i,view===a?'active':'')).join('');
  $('#vault').innerHTML=icon('lock')+(dirty?'Save list':'My files');
  $('#foot').innerHTML=`<div class="row sep"><small>${demo?'Fictional sample · WhatsApp disabled':dirty?'Unsaved changes · Save an encrypted file before leaving.':'Session only · Your contacts stay in this tab.'}</small>${btn('help','How it works','','small ghost')}</div>`;
  if(view==='people')peopleView();else if(view==='insights')charts();else if(view==='occasions')occasions();else drafts()
}
function go(page){view=page;render();window.scrollTo(0,0)}
function heading(title,sub,buttons=''){return `<div class="title row sep"><div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div><div class="actions">${buttons}</div></div>`}
function hero(tag,title,body,buttons){return `<section class="hero"><div><div class="eyebrow">${tag}</div><h2>${title}</h2><p>${body}</p><div class="actions">${buttons}</div></div>${art}</section>`}
function peopleView(){
  const n=data.people.length;
  main.innerHTML=heading('Your people',n?`${n} number${n===1?'':'s'} · ${data.people.filter(p=>p.activity).length} with chat activity${demo?' · Sample list':''}`:'Find the people you want to reach.',demo?btn('exit','Exit sample')+btn('import','Import contacts','upload','primary'):(activeProfile==='Business'?btn('business','Business API','lock'):'')+btn('add','Add person','plus')+btn('import','Import contacts','upload')+btn('bulk','Import chats','draft','primary'))+
  campaign()+jobPanel()+(n?connected()+reminders():'')+searchBox()+
  `<div id="filters"></div><div id="chips" class="chips"></div><div class="toolbar"><div class="search">${icon('search')}<input id="query" aria-label="Search people" type="search" placeholder="Search name or number" value="${esc(f.q)}"></div>
  ${select('activity','Chat activity',{any:'All activity',recent:'Last 30 days',regular:'8+ days in 90',Frequent:'Frequent · 20+ days',Regular:'Regular · 8–19 days',Occasional:'Occasional · 1–7 days','One-sided':'One-sided',quiet:'Quiet for 90+ days',known:'With chat data',unknown:'No chat data'},f.activity)}
  ${select('birth','Birthday',{any:'All birthdays',today:'Today',week:'Next 7 days',fortnight:'Within 14 days',month:'Next 30 days',known:'Has birthday',missing:'No birthday'},f.birth)}
  ${select('status','Eligibility',{all:'All statuses',ready:'Eligible',muted:'Excluded'},f.status)}
  ${select('sort','Sort by',{default:'Sort by',name:'Name A–Z',score:'Closeness score',recent:'Last chat',volume:'Most messages',birthday:'Birthday'},f.sort)}</div>
  <div id="summary"></div><div id="list"></div><div id="dock"></div>`;
  $('#smartForm').onsubmit=e=>{e.preventDefault();applyWords($('#smart').value)};
  $('#sort').onchange=e=>{f.sort=e.target.value;list()};
  $('#query').oninput=e=>{f.q=e.target.value;resetMatches()};
  for(const k of ['activity','birth','status'])$('#'+k).onchange=e=>{f[k]=e.target.value;resetMatches()};
  list()
}
function resetMatches(){chosen.clear();limit=80;list()}
function matches(){
  if(f.invalid)return [];
  const now=today(),ledger=new Map();
  for(const d of data.drafts)if((d.period||Season.eventId(data.preset,now))===Season.eventId(eventName,now)&&['Done','Scheduled'].includes(d.state))ledger.set(d.id,d.state);
  return sortPeople(data.people.filter(p=>{
    if(!match(p,f,now)||!Season.matches(p,f.smart,now))return false;
    const state=p.occasions?.[Season.eventId(eventName,now)]||ledger.get(p.id);
    if(f.smart?.pending&&state||f.smart?.completed&&!state)return false;
    if(f.ledger&&(p.mute?'Excluded':state||'Remaining')!==f.ledger)return false;
    return true
  }),now)
}
function list(){
  const shown=matches(),eligible=shown.filter(p=>!p.mute),n=data.people.length;
  $('#chips').innerHTML=['All people',...groups].map((g,i)=>`<button data-action="group" data-i="${i}" aria-pressed="${i?f.groups.includes(g):!f.groups.length}">${g} <span class="count">${i?data.people.filter(p=>p.group===g).length:n}</span></button>`).join('');
  $('#filters').innerHTML=(f.invalid?'<span>Fix or reset your query to see matches.</span>':filterLabel())+(f.ledger?'<span class="pill c2">'+esc(f.ledger)+'</span>':'');
  $('#summary').innerHTML=`<div class="row sep"><div class="actions"><b>${shown.length} matches</b><small>${eligible.length} eligible</small>${JSON.stringify(f)!==JSON.stringify(defaults())?btn('reset','Reset filters','close','ghost small'):''}</div><div class="actions">${btn('allMatches','Select matches','','small',eligible.length?'':'disabled')}${btn('greetMatches','Write greetings','draft','small primary',eligible.length?'':'disabled')}</div></div>`;
  const now=today();
  $('#list').innerHTML=`<div class="table"><div class="head"><input id="all" type="checkbox" aria-label="Select all eligible matches" ${eligible.length?'':'disabled'} ${eligible.length&&eligible.every(p=>chosen.has(p.id))?'checked':''}><span>Contact</span><span>Circle</span><span>Last chat</span><span class="birthcol">Birthday</span><span></span></div>`+
  (shown.length?shown.slice(0,limit).map(p=>{
    const s=stats(p,now),c=groups.indexOf(p.group),initials=p.name.split(/\s+/).slice(0,2).map(w=>Array.from(w)[0]).join('').toUpperCase();
    return `<div class="entry ${chosen.has(p.id)?'picked':''}"><input type="checkbox" data-key="${p.id}" aria-label="Select ${esc(p.name)}" ${p.mute?'disabled':''} ${chosen.has(p.id)?'checked':''}>
    <button class="person" data-action="edit" data-id="${p.id}"><span class="avatar c${c}">${esc(initials)}</span><span>${esc(p.name)}<small>${esc(p.phone)}${p.multi?' · Multiple numbers':''}${seenFor(p)?' · '+esc(seenFor(p)):''}</small></span></button>
    <div class="gcol"><span class="pill c${c}">${p.group}</span> ${p.auto?'<small class="note">Suggested</small>':''} ${p.mute?'<strong class="danger">Excluded</strong>':''}</div>
    <div class="activitycol">${p.activity?`${s.age?s.age+'d ago':'Today'} <span class="note">${Bulk.pattern(p.activity,now)} · Score ${scoreOf(p).score}</span>`:btn('chat','Add chat','','small ghost',`data-id="${p.id}"`)}</div>
    <div class="birthcol ${!p.b?'none':''}">${p.b?s.until===0?'🎂 Today':simple(nextDate(p.b)):'—'}</div>${btn('edit','','edit','ghost more',`aria-label="Edit ${esc(p.name)}" data-id="${p.id}"`)}</div>`
  }).join(''):`<div class="empty"><h3>${n?'No matches':'Your list is empty'}</h3><p>${n?'Try a different circle or a wider date range.':'Start with contacts or import your chat activity.'}</p>${n?btn('reset','Clear filters'):btn('help','View import guide')}</div>`)+'</div>'+(shown.length>limit?btn('more','Show more','','ghost'):'');
  $('#all').indeterminate=eligible.some(p=>chosen.has(p.id))&&!eligible.every(p=>chosen.has(p.id));
  $('#all').onchange=e=>{chosen=new Set(e.target.checked?eligible.map(p=>p.id):[]);list()};
  $('#dock').innerHTML=chosen.size?`<div class="dock row sep"><strong>${chosen.size} selected</strong><div class="actions">${btn('none','Clear','','ghost')}${btn('assign','Group')}${btn('compose','Write','draft','primary')}</div></div>`:''
}
function importPop(){
  popup('Import contacts',`<p>On iPhone, open Contacts → Lists. Hold a list, choose Export, select names, phone numbers and birthdays, then save to Files.</p>
  <label>Contact cards (.vcf)<input type="file" id="cards" accept=".vcf,text/vcard,text/x-vcard"></label>
  <label>Local mobile numbers${select('region','Local number format',{NG:'Nigeria (+234)',GB:'UK (+44)',INT:'International only'},'NG')}</label>
  <p class="note">Use +country code for other countries. Each distinct number gets its own row. Check the right number before drafting.</p>
  <label>Circle for new numbers${select('target','Circle',{Auto:'Suggest from names',...groupsObj},'Auto')}</label>${btn('parse','Review import','arrow','primary')}`)
}
let pending=null;
async function readText(input){
  let file=$(input).files[0];if(!file||!file.size||file.size>50000000)throw Error('Choose a non-empty file under 50 MB.');
  return await file.text()
}
async function parse(){
  const form=$('#region'),region=form.value,group=$('#target').value;
  const result=parseCards(await readText('#cards'),region);
  if(!form.isConnected)return;
  const seen=new Set(demo?[]:data.people.map(p=>p.phone));let dupe=0;
  pending=[];
  for(const p of result.rows){if(seen.has(p.phone)){dupe++;continue}seen.add(p.phone);const guess=group==='Auto'?Bulk.suggest(p.name,null).group:group;
    pending.push({...p,id:id(),group:guess,auto:group==='Auto'&&guess!=='Unsorted',manual:group!=='Auto'&&guess!=='Unsorted'})}
  popup('Review import',`<p>${pending.length} new numbers · ${group==="Auto"?"automatic circle suggestions":esc(group)}. ${dupe} duplicates ignored, ${result.skipped} cards skipped, ${result.invalid} unsupported numbers. ${result.extra} cards have multiple numbers. Existing entries stay unchanged.</p>
  <div class="review">${pending.slice(0,100).map(p=>`<div class="rule break">${esc(p.name)} · ${esc(p.phone)} · ${esc(p.group)}${p.b?' · '+simple(nextDate(p.b)):''}</div>`).join('')}</div>${pending.length>100?'<p>Showing the first 100.</p>':''}<div class="actions">${btn('import','Back')}${btn('confirmImport','Import '+pending.length,'upload','primary',pending.length?'':'disabled')}</div>`)
}
function edit(p){
  popup(p?'Edit person':'Add person',`<form id="personForm">${summaryFor(p)}${bulkSummary(p?.activity)}<label>Full name<input required maxlength="120" name="name" value="${esc(p?.name)}"></label>
  <label>WhatsApp number<input name="phone" required type="tel" placeholder="+234… or 080…" value="${esc(p?.phone)}" ${demo?'readonly':''}></label>
  <div class="grid"><label>Greeting name<input name="nick" maxlength="50" placeholder="First name" value="${esc(p?.nick)}"></label><label>Birthday (MM-DD)<input name="b" placeholder="03-25" maxlength="5" value="${esc(p?.b)}"></label></div>
  <label>Circle${select('target','Circle',groupsObj,p?.group||'Unsorted')}</label>
  <label class="check"><input type="checkbox" name="mute" ${p?.mute?'checked':''}>Exclude from greetings and reminders</label>
  ${p?`<div class="row">${btn('chat',p.activity?'Replace chat':'Add chat','','small',`data-id="${p.id}"`)}${p.activity?btn('forget','Clear activity','','small',`data-id="${p.id}"`):''}</div><p class="note">Editing this contact removes their existing draft. Save edits before opening chat tools.</p>`:''}
  <div class="actions sep"><button type="submit" class="primary">Save person</button>${p?btn('delete','Remove','','danger ghost',`data-id="${p.id}"`):''}</div></form>`);
  $('#personForm').onsubmit=e=>{
    e.preventDefault();const fields=new FormData(e.target),phone=demo?p.phone:normal(fields.get('phone')),name=fields.get('name').trim(),b=birthday(fields.get('b'));
    if(!name||!phone||(!b&&fields.get('b')))return $('#err').textContent='Check the name, international number and birthday (MM-DD).';
    if(data.people.some(r=>r.phone===phone&&p!==r))return $('#err').textContent='This number is already in your list.';
    const row={id:p?.id||id(),name,phone,b,manual:true,auto:false,group:$('#target').value,mute:fields.has('mute'),nick:fields.get('nick').trim(),activity:p?.phone===phone?p.activity:null,multi:p?.multi||false};
    if(p&&p.phone!==phone){delete p.occasions;delete p.reason;delete p.consent}if(p)Object.assign(p,row);else data.people.push(row);
    data.drafts=data.drafts.filter(d=>d.id!==row.id);chosen.clear();f=defaults();done()
  }
}
function done(){change();closePop();render()}
function chatPop(p){
  if(demo)return popup('Sample activity','<p>Sample chats are simulated. Import your own contacts to link a real export.</p>');
  popup('Chat with '+p.name,`<p>Use this person’s one-to-one WhatsApp chat. Tap their name → Export chat → Without media. Extract the ZIP if needed.</p>
  <label>Chat text<input type="file" id="text" accept=".txt,text/plain"></label><label>Export date order${select('order','Date order',{DMY:'Day / month / year',MDY:'Month / day / year'},'DMY')}</label>
  <p class="note">Only active dates and counts are kept. Check the person and date order. Imports replace this person’s activity.</p>${btn('parseChat','Preview activity','arrow','primary',`data-id="${p.id}"`)}`)
}
function queries(){
  popup('Saved lists',`<p>Save your current filters. Dates update each time you open a list. Changing filters clears selections.</p>
  <label>List name<input id="listName" maxlength="48" placeholder="Friends I speak to often"></label>
  ${btn('saveQuery','Save current filters','save','primary',f.invalid?'disabled':'')}
  <p>${esc(f.groups.join(' or ')||'All people')} · ${matches().length} matches</p>
  ${data.queries.map((r,i)=>`<div class="row sep rule"><button class="ghost break" data-action="useQuery" data-i="${i}">${esc(r.label)}</button>${btn('dropQuery','Remove','','danger small',`data-i="${i}"`)}</div>`).join('')}`)
}

function download(blob,name){
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function occasions(){
  const now=today(),all=data.people.filter(p=>p.b&&!p.mute).sort((a,b)=>stats(a,now).until-stats(b,now).until);
  main.innerHTML=heading('Occasions','Dates and reminders use Lagos time (WAT).'+(demo?' · Sample list':''),btn('fortnight','Birthdays within 14 days','date','primary'))+
  `<div class="split"><div class="card"><h2>Birthdays</h2><p>${all.length} eligible birthdays · nearest first</p>${all.length?all.map(p=>{
    let s=stats(p,now);return `<div class="rule row sep"><div class="break"><strong>${esc(p.name)}</strong><br><small>${simple(nextDate(p.b))} · ${s.until?'In '+s.until+' days':'Today'}</small></div>${btn('wish','Write','draft','small',`data-id="${p.id}"`)}</div>`
  }).join(''):'<p>Add a birthday in People to see it here.</p>'}</div>
  <div><div class="card"><h2>Annual reminders</h2><p>Download a calendar file, then import it into your calendar. Alerts are set for 9 am WAT and depend on your calendar settings.</p>
  <label>Occasion${select('occasion','Occasion',{birth:'All eligible birthdays',chosen:'Selected birthdays only',christmas:'Christmas · 25 Dec',year:'New Year · 1 Jan',custom:'Choose a date'},'birth')}</label>
  <div id="custom" hidden><label>Reminder title<input id="customName" maxlength="70"></label><label>Date (MM-DD)<input id="customDate" placeholder="12-24"></label></div>
  <p class="note">Birthday events include names. Use a private calendar. February 29 repeats only in leap years. Reimporting may create duplicates. Changes here won’t update imported events.</p>
  ${btn('calendar','Download .ics','down','primary',demo?'disabled':'')}<div class="error" id="issue"></div></div>
  <div class="card"><h3>Seasonal greetings</h3><p>Pick a saved list in People, select recipients and choose Write. Use WhatsApp’s scheduling option if available. Reminders never send messages.</p>${btn('people','Choose people','people')}</div></div></div>`;
  $('#occasion').onchange=e=>$('#custom').hidden=e.target.value!=='custom'
}
function makeCalendar(){
  if(demo)return;
  const k=$('#occasion').value;
  let items=[];
  if(k==='chosen'||k==='birth'){
    items=data.people.filter(p=>!p.mute&&p.b&&(k==='birth'||chosen.has(p.id))).map(p=>({title:'Birthday · '+p.name,b:p.b,id:p.id}))
  }else{
    const title=k==='custom'?$('#customName').value.trim():k==='year'?'Review New Year greetings':'Review Christmas greetings';
    const b=k==='custom'?birthday($('#customDate').value):k==='year'?'01-01':'12-25';
    if(b&&title)items.push({title,b,id:k==='custom'?id():k})
  }
  if(!items.length)return $('#issue').textContent='Check the date, title or selected birthdays.';
  $('#issue').textContent='';download(new Blob([calendar(items)],{type:'text/calendar;charset=utf-8'}),'circles.ics')
}
function compose(people,preset){composer(people,preset)}
function drafts(){
  const ds=data.drafts;
  main.innerHTML=heading('Your drafts',ds.length?`${ds.filter(d=>d.state==='Ready').length} ready · ${ds.filter(d=>d.state==='Done').length} marked done · ${ds.filter(d=>d.state==='Scheduled').length} scheduled · ${ds.filter(d=>d.state==='Skipped').length} skipped`:'Prepare individual messages before opening WhatsApp.',btn('people','Choose people','people'));
  if(!ds.length){main.innerHTML+=hero('New greeting','Start with your people','Select one or more contacts in People and choose Write to create personalised drafts.',btn('people','Go to people','arrow','primary'));return}
  index=Math.min(index,ds.length-1);
  const directory=new Map(data.people.map(p=>[p.id,p]));
  const d=ds[index],p=directory.get(d.id);
  main.innerHTML+=`<div class="split"><div class="card"><div class="row sep"><h2>${esc(d.event||data.preset)}</h2>${btn('clearQueue','Clear drafts','','small danger')}</div>
  <p>${demo?'Sample list · opening WhatsApp is disabled.':'One at a time · check each name and number.'}</p>
  <div class="review">${ds.map((r,i)=>`<button data-action="pickDraft" data-i="${i}" class="${index===i?'selected':''}"><span class="break">${esc(directory.get(r.id).name)} · ${esc(r.event||data.preset)} · ${r.state}</span></button>`).join('')}</div></div>
  <div class="card"><h2 class="break">${esc(p.name)}</h2><small>${esc(p.phone)} · ${esc(p.group)} · ${d.state}${p.b?' · Birthday '+simple(nextDate(p.b)):''}</small>
  <label>Personal message<textarea id="msg" rows="5" maxlength="1500" ${d.state!=='Ready'?'readonly':''}>${esc(d.msg)}</textarea></label>
  <p class="note">Opening WhatsApp shares this number and draft with WhatsApp. Verify the sending account and recipient, then tap Send. Use WhatsApp’s scheduling option if available. Mark your choice here afterwards. These labels don’t send, reschedule or cancel anything.</p>
  <div class="actions">${d.state==='Ready'?btn('open','Open WhatsApp','arrow','primary',demo||p.mute?'disabled':'')+btn('copy','Copy message')+btn('mark','Mark done')+btn('scheduled','Mark scheduled')+btn('skip','Skip','','ghost'):btn('reopen','Return to queue')}</div><div id="issue" class="error"></div></div></div>`;
  $('#msg').oninput=e=>{d.msg=e.target.value;change();if(!demo){$('#vault').innerHTML=icon('lock')+'Save list';$('#foot small').textContent='Unsaved changes · Save before leaving.'}};
  const selected=$('.review .selected');$('.review').scrollTop=selected.offsetTop-$('.review').offsetTop
}
function vault(){
  popup('My files',`<p>Contacts, activity totals, saved lists and drafts live in this tab. Save a password-protected file to use them again. Keep the latest copy private.</p>
  <div class="actions">${btn('save','Save encrypted file','lock','primary',demo||!data.people.length?'disabled':'')}${btn('restore','Open saved file','upload')}</div>
  <p class="note">No automatic backup. Keep the newest copy somewhere private. Clearing this tab leaves downloaded files and calendar entries intact.</p>${btn('wipe','Clear current profile','','danger')}`)
}
function passwordPop(mode){
  popup(mode==='save'?'Save encrypted file':'Open saved file',`<p>${mode==='save'?'Use a unique passphrase of at least 12 characters. A lost passphrase cannot be recovered.':'Opening a file replaces this session. Save your current changes first.'}</p>
  <form id="cryptoForm">${mode==='restore'?'<input id="backup" type="file" required aria-label="Encrypted file">':''}
  <label>Passphrase<input id="password" type="password" required minlength="12" autocomplete="off"></label>
  ${mode==='save'?'<label>Confirm passphrase<input id="repeat" type="password" required autocomplete="off"></label>':''}
  <button class="primary" id="cryptBtn">${mode==='save'?'Download file':'Unlock file'}</button></form>`);
  $('#cryptoForm').onsubmit=async e=>{
    e.preventDefault();const pw=$('#password').value,el=$('#cryptBtn'),form=e.target;
    if(!crypto.subtle)return $('#err').textContent='Use HTTPS or localhost for encrypted files.';
    if(mode==='save'&&$('#repeat').value!==pw)return $('#err').textContent='Passphrases do not match.';
    el.disabled=true;
    try{
      if(mode==='save'){
        data.holiday=eventName;const blob=await pack(data,pw);if(!form.isConnected)return;
        download(blob,'Circles-'+activeProfile+'-'+today()+'.circles')
      }else{
        let file=$('#backup').files[0];if(file.size>50000000)throw Error();
        const x=await unpack(file,pw);if(!form.isConnected)return;
        if((x.profile||'Personal')!==activeProfile){$('#err').textContent='This file belongs to another profile. Switch profiles first.';return}
        checkFile(x);start();data=x;data.profile=activeProfile;eventName=x.holiday==='New Year'?'New Year':'Christmas';for(const d of data.drafts){d.event=d.event||data.preset;d.period=d.period||Season.eventId(d.event);if(['Done','Scheduled'].includes(d.state))setState(d,d.state)}
      }
      dirty=false;closePop();render();notify(mode==='save'?'Download requested. Check your Files app.':'File unlocked in this tab.')
    }catch{if(form.isConnected)$('#err').textContent='Could not process file. Check the passphrase and file format.'}finally{el.disabled=false}
  }
}
function checkFile(x){
  const seen=new Set();const str=v=>typeof v==='string';
  for(const p of x.people){
    if(!str(p.id)||!/^[\da-f-]{36}$/.test(p.id)||seen.has(p.id)||!str(p.name)||!p.name.trim()||!str(p.nick)||!str(p.phone)||!p.phone||normal(p.phone)!==p.phone||!groups.includes(p.group)||!str(p.b)||birthday(p.b)!==p.b)throw Error();
    if(p.occasions&&Object.values(p.occasions).some(s=>!['Done','Scheduled'].includes(s)))throw Error();
    if(p.activity&&(!Array.isArray(p.activity.days)||!/^\d{4}-\d\d-\d\d$/.test(p.activity.last)))throw Error();
    seen.add(p.id)
  }
  if(!Array.isArray(x.queries)||!Array.isArray(x.drafts)||!Object.hasOwn(presets,x.preset)||!str(x.body))throw Error();
  for(const r of x.queries){if(r.f.words){r.f.smart=Season.parse(r.f.words)}else delete r.f.smart;if(!str(r.label)||!Array.isArray(r.f.groups)||!r.f.groups.every(g=>groups.includes(g))||!str(r.f.q))throw Error()}
  for(const d of x.drafts)if((d.event&&!Object.hasOwn(presets,d.event))||!x.people.some(p=>p.id===d.id&&!p.mute)||!['Ready','Done','Skipped','Scheduled'].includes(d.state)||!str(d.msg))throw Error()
}
function help(){
  popup('How it works',`<h3>Bulk import in your browser</h3><p>Open a saved file or import contacts first for better name matching. Choose Import chats. Choose the folder containing Manifest.db in Chrome or Edge. For encrypted backups, export CSV with iMazing. Confirm one-to-one matches before applying.</p><h3>How suggestions work</h3><p>Family and business labels use names. Regular two-way activity can suggest Friends. Over 90 days, Frequent starts at 20 active days, Regular at 8 and Occasional below 8. One-sided means fewer than 10% in one direction across at least 20 known records. Dormant starts at 90 days since the last record. Unknown means no activity data.</p><h3>1 · Bring in contacts</h3><p>On iPhone, open Contacts → Lists. Hold a list → Export. Include names, numbers and birthdays. Save the .vcf to Files, then choose Import contacts. Select a circle per list or group people later.</p>
  <h3>2 · Find the right people</h3><p>Choose any circles together. Activity, birthday and status filters narrow the result. Try “family and friends except work” or “friends with at least 20 messages”. Saved lists stores the filters. The top checkbox selects every eligible match, including rows below the page limit.</p>
  <h3>3 · Add chat activity if useful</h3><p>Open a person to add a one-to-one text export. Counts cover both sides. Eight active days in the last 90 is a filter, never a relationship label. No chat data means unknown.</p>
  <h3>4 · Review each message</h3><p>Choose Write, review names, then open one draft at a time. Use Occasions for calendar reminders. Save an encrypted file before closing the tab.</p><p class="note">This independent tool doesn’t sign in to WhatsApp or detect who has an account. Excluding a number here doesn’t block it on your phone.</p>`)
}
let activityPreview;
document.addEventListener('change',e=>{const k=e.target.dataset.key;if(k){e.target.checked?chosen.add(k):chosen.delete(k);list()}});
document.addEventListener('click',async e=>{
  const target=e.target.closest('[data-action]');if(!target)return;e.preventDefault();
  const {action:a,id:k,i}=target.dataset,p=person(k);
  try{
    if(activeProfile==='Business'&&['restore','wipe','profile','sample'].includes(a)){
      if(waiting()){notify('Cancel or finish pending Business messages before leaving this workspace.');return}
      if(['restore','wipe','sample'].includes(a))jobs.clear()
    }
    if(['people','drafts','occasions','insights'].includes(a)){go(a);return}
    if(['bulk','folder','standalone','readBackup','readCSV','batchNone','batchSafe','batchPage','batchNext','batchBack','applyBulk'].includes(a)){await bulkAction(a);return}
    switch(a){
      case 'setup':setupGuide();break;
      case 'examples':queryHelp();break;
      case 'askExample':closePop();applyWords(questions[i][1]);break;
      case 'disconnect':sources.delete(data);peopleView();notify('Folder removed from this tab. Imported activity stays in your list.');break;
      case 'refresh':await refreshBackup();break;
      case 'reviewAuto':reclassify();break;
      case 'business':businessSetup();break;
      case 'cancelBusiness':for(const j of jobs.values())if(j.p.id===k&&j.owner===data&&j.state==='Waiting')jobs.delete(j.to);render();break;
      case 'prefs':prefs();break;
      case 'install':if(installEvent){await installEvent.prompt();installEvent=null;closePop()}break;
      case 'profile':switchProfile();break;
      case 'export':downloadExcel();break;
      case 'holiday':audience();break;
      case 'event':eventName=eventName==='Christmas'?'New Year':'Christmas';if(f.smart?.event)f=defaults();chosen.clear();peopleView();break;
      case 'quick':applyWords(quickQueries[i][1]);break;
      case 'chart':{
        const {kind,value}=target.dataset;f=defaults();
        if(kind==='group')f.groups=[value];else if(kind==='activity')f.activity=value;else f.ledger=value;
        chosen.clear();go('people');break}
      case 'allMatches':chosen=new Set(matches().filter(p=>!p.mute).map(p=>p.id));list();break;
      case 'greetMatches':compose(chosen.size?available():matches().filter(p=>!p.mute),f.smart?.birth||['today','week','fortnight','month'].includes(f.birth)?'Birthday':eventName);break;
      case 'skipGreeted':for(const el of modal.querySelectorAll('#recipientList input:checked'))if(seenFor(person(el.value),editing.event))el.checked=false;previewMessage();break;
      case 'sample':start(true);render();break;
      case 'exit':start();render();break;
      case 'close':pending=null;activityPreview=null;closePop();break;
      case 'help':help();break;
      case 'import':pending=null;importPop();break;
      case 'parse':await parse();break;
      case 'confirmImport':
        if(demo)start();data.people=data.people.concat(pending);pending=null;chosen.clear();f=defaults();done();break;
      case 'add':edit();break;
      case 'edit':edit(p);break;
      case 'delete':
        if(confirm('Remove this person and their draft from this session?')){
          data.people=data.people.filter(x=>x.id!==k);data.drafts=data.drafts.filter(d=>d.id!==k);chosen.delete(k);done()
        }break;
      case 'chat':chatPop(p);break;
      case 'parseChat':{
        const field=$('#order'),order=field.value;const parsed=chat(await readText('#text'),order);if(!field.isConnected)return;activityPreview=parsed;
        popup('Review activity',`<p>${esc(p.name)} · ${esc(p.phone)}</p><p>${activityPreview.count} message headers. Last chat on ${activityPreview.last}. Active on ${activityPreview.days.length} of the last 90 days.</p>${btn('applyChat','Confirm person and dates','','primary',`data-id="${p.id}"`)}`);break}
      case 'applyChat':p.activity=activityPreview;activityPreview=null;chosen.clear();done();break;
      case 'forget':p.activity=null;chosen.clear();done();break;
      case 'group':{
        const g=groups[+i-1];f.groups=!g?[]:f.groups.includes(g)?f.groups.filter(v=>v!==g):[...f.groups,g];resetMatches();break}
      case 'reset':f=defaults();chosen.clear();peopleView();break;
      case 'fortnight':case 'week':case 'recent':f=defaults();if(a!=='recent')f.birth=a;else f.activity='recent';f.status='ready';chosen.clear();go('people');break;
      case 'none':chosen.clear();list();break;
      case 'more':limit+=80;list();break;
      case 'assign':popup('Group '+chosen.size+' people',`<label>Move to${select('target','Circle',groupsObj,'Friends')}</label>${btn('setGroup','Apply circle','','primary')}`);break;
      case 'setGroup':for(let row of available()){row.group=$('#target').value;row.manual=true;row.auto=false}chosen.clear();done();break;
      case 'queries':queries();break;
      case 'saveQuery':{
        let label=$('#listName').value.trim();if(f.invalid)throw Error('Fix the query before saving it.');if(!label||data.queries.some(r=>r.label===label))throw Error('Choose a new list name.');
        data.queries.push({label,f:structuredClone(f)});done();notify('List saved in this session.');break}
      case 'useQuery':f={...defaults(),...structuredClone(data.queries[i].f)};if(['Christmas','New Year'].includes(f.smart?.event))eventName=f.smart.event;chosen.clear();closePop();peopleView();break;
      case 'dropQuery':data.queries.splice(+i,1);done();break;
      case 'calendar':makeCalendar();break;
      case 'compose':compose(available(),f.smart?.birth||f.birth==='today'||f.birth==='week'||f.birth==='fortnight'||f.birth==='month'?'Birthday':null);break;
      case 'wish':compose([p],'Birthday');break;
      case 'generate':generateDrafts();break;
      case 'pickDraft':index=+i;drafts();break;
      case 'open':{
        let d=data.drafts[index],r=person(d.id);if(jobs.get(r.phone)?.owner===data&&['Submitting','Waiting'].includes(jobs.get(r.phone).state))throw Error('A Business message is pending for this number.');
        if(!demo&&!r.mute&&d.state==='Ready')window.open(wa(r.phone,d.msg),'_blank','noopener,noreferrer');break}
      case 'copy':{
        try{await navigator.clipboard.writeText(data.drafts[index].msg);notify('Greeting copied. Check the recipient before pasting.')}
        catch{$('#msg').select();notify('Copy the selected message using your device’s Copy command.')}break}
      case 'mark':case 'scheduled':case 'skip':case 'reopen':{
        const ds=data.drafts;setState(ds[index],a==='mark'?'Done':a==='scheduled'?'Scheduled':a==='skip'?'Skipped':'Ready');
        if(a!=='reopen'){const n=ds.findIndex(v=>v.state==='Ready');if(n>=0)index=n}
        change();render();break}
      case 'clearQueue':if(confirm('Clear all drafts? Completed and scheduled marks stay saved with your contacts.')){data.drafts=[];change();render()}break;
      case 'vault':vault();break;
      case 'save':case 'restore':passwordPop(a);break;
      case 'wipe':if(confirm('Clear the '+activeProfile+' profile in this tab, including unsaved changes?')){closePop();start();pending=null;activityPreview=null;render()}break
    }
  }catch(err){let out=$('#err')||$('#issue');if(out)out.textContent=err.message;else notify(err.message)}
});
window.addEventListener('beforeunload',e=>{if(hasUnsaved()||waiting()){e.preventDefault();e.returnValue=true}});
setupV3();start();render();
