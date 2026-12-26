'use strict';
// Sources belong to the in-memory workspace, never the encrypted download or browser storage.
const sources=new WeakMap();
const scoreOf=p=>Signals.metrics(p.activity,today());
function connected(){
  const source=sources.get(data);
  if(demo)return '';
  const counts=data.people.filter(p=>p.auto||p.group==='Unsorted'||p.multi).length;
  return `<aside class="sourcebar row sep"><div class="inline"><span class="lamp ${source?'live':''}"></span>
    <span>${source?'iPhone backup · read access in this tab':data.snapshot?'Last import · '+esc(data.snapshot.label):data.people.length?'Local contact list':'Get started'}
    <small>${data.snapshot?esc(data.snapshot.date)+' · '+esc(data.snapshot.count)+' chats applied':data.people.length?'Use a backup for chat activity.':'Choose a source, review your circles, then write a greeting.'}</small></span></div>
    <div class="actions">${counts?btn('reviewAuto','Check '+counts+' suggestions','','small ghost'):''}
    ${source?btn('refresh','Refresh backup','','small primary')+btn('disconnect','Disconnect','','small'):''}
    ${btn('setup',activeProfile==='Business'?'Business setup':'Connection guide','','small')}</div></aside>`
}
function setupGuide(){
  const business=activeProfile==='Business';
  popup(business?'WhatsApp Business':'Use WhatsApp with Circles',`<p>${business?'For your separate Business list, use CSV or contact cards.':'Circles reads the files you select locally. Your personal WhatsApp account stays signed in with WhatsApp.'}</p>
  <div class="guideItem"><b>1 &nbsp; Bring in people</b><p>On iPhone, open Contacts → Lists. Hold a list, choose Export and save the vCard. Import it first for names and birthdays.</p>${btn('import','Import contacts','people')}</div>
  <div class="guideItem"><b>2 &nbsp; Add chat activity</b><p>${business?'Choose a supported export for this business number.':'In Apple Devices on Windows, finish a local backup. Open Manage Backups → Show in Explorer. Select the device folder containing Manifest.db in Chrome or Edge. If encrypted, keep encryption on and choose a CSV export.'}</p>${btn('bulk','Import chats','upload','primary')}</div>
  <div class="guideItem"><b>3 &nbsp; Find people and prepare messages</b><p>Try “top 5 friends” or “everyone not yet greeted except work”. Select Write greetings, check names and create drafts. To send, open a draft and tap Send in WhatsApp. Mark done here and save your list.</p>
  <a class="btn" rel="noopener noreferrer" target="_blank" href="https://web.whatsapp.com/">Open official WhatsApp Web ↗</a>
  <p class="note">Pair a computer only on WhatsApp’s site. Pairing there does not give Circles access to your chats. Never enter a WhatsApp login code here.</p></div>
  ${business?btn('business','Cloud API setup','lock','primary'):btn('help','Detailed guide','','ghost')}`)
}
async function refreshBackup(){
  if(!sources.has(data))return;
  modal.classList.add('wide');
  popup('Refresh backup','<p>Read the latest completed backup from the same folder. Check the changes before applying them.</p><div role="status" id="progress"></div>');
  await readBatch('refresh')
}
function summaryFor(p){
  if(!p)return '';
  const m=scoreOf(p),a=p.activity;
  const why=p.manual?'You chose this circle.':p.reason||Bulk.suggest(p.name,a).reason;
  return `<section class="scorebox"><b>${esc(p.group)}</b> · ${esc(why)}
    ${a?`<div class="row sep"><strong>Closeness score · ${m.score}/100</strong><progress value="${m.score}" max="100"></progress></div>
    <small>${m.days} active days in 90 · ${m.gap} days since last chat. ${m.mine+m.theirs?`You started ${m.mine} days and they started ${m.theirs}.`:'No timed conversation starts available.'}${m.peak?' Busiest past month this year had '+m.peak+' active days.':''}</small>
    <details><summary>How the score works</summary><p>Activity contributes 40 points, recency 25, two-way balance 20 and message volume 15. This estimates interaction, not feelings. Missing direction contributes zero balance points. A start means the first known message of a day in this or last calendar year.</p></details>`:'<small>Import chat activity to calculate a score.</small>'}</section>`
}
function reclassify(){
  const rows=data.people.filter(p=>p.auto||p.group==='Unsorted'||p.multi).map(p=>({p,activity:p.activity,locked:p.manual,...Bulk.suggest(p.name,p.activity)}));
  Season.learn(rows,data.people);
  const changes=new Map();
  popup('Check suggestions',`<p>Check the proposed circles and correct any mistakes. Confirmed labels are protected on later imports. Unchecked names stay unchanged.</p>
    <input type="search" id="checkFind" placeholder="Search names or circles" aria-label="Filter suggestions">
    <div id="checkRows"></div><div class="row sep" id="checks"></div>${btn('approve','Confirm selected','','primary')}`);
  let page=0;
  const draw=()=>{
    const term=$('#checkFind').value.trim().toLowerCase(),items=rows.filter(r=>(r.p.name+' '+r.group).toLowerCase().includes(term));
    const max=Math.max(1,Math.ceil(items.length/15));
    $('#checkRows').innerHTML=items.slice(page*15,page*15+15).map(r=>{
      const key=r.p.id;
      return `<div class="review4"><input type="checkbox" data-review="${key}" aria-label="Confirm ${esc(r.p.name)}" ${changes.has(key)?'checked':''}><div><b>${esc(r.p.name)}</b> · ${esc(r.p.group)}
        <small>${esc(r.reason)}${r.p.multi?' Check number '+esc(r.p.phone):''}</small></div>
        <select aria-label="Suggested circle for ${esc(r.p.name)}" data-review="${key}">${opts(groupsObj,changes.get(key)||r.group)}</select></div>`
    }).join('')||'<p>No names match.</p>';
    $('#checks').innerHTML=`<button type="button" id="prev4" ${page?'':'disabled'}>Previous</button><span>${page+1} / ${max} · ${changes.size} selected</span><button type="button" id="next4" ${page+1>=max?'disabled':''}>Next</button>`;
    $('#prev4').onclick=()=>{page--;draw()};$('#next4').onclick=()=>{page++;draw()}
  };
  $('#checkFind').oninput=()=>{page=0;draw()};
  $('#checkRows').onchange=e=>{
    const el=e.target, key=el.dataset.review;
    if(el.type==='checkbox'&&!el.checked)changes.delete(key);
    else changes.set(key,el.parentElement.querySelector('select').value);
    draw()
  };
  modal.querySelector('[data-action=approve]').onclick=()=>{
    if(!changes.size){$('#err').textContent='Check one or more names first.';return}
    for(const p of data.people)if(changes.has(p.id)){p.group=changes.get(p.id);p.manual=true;p.auto=false}
    chosen.clear();done();notify(changes.size+' circles confirmed. Review existing drafts before sending.')
  };
  draw()
}
function reminders(){
  const now=today(),due=data.people.filter(p=>!p.mute&&p.b&&stats(p,now).until<7&&!seenFor(p,'Birthday'));
  const dates=[['Christmas','12-25'],['New Year','01-01']].filter(([,d])=>dateGap(nextDate(d,now),now)<7);
  if(!due.length&&!dates.length)return '';
  return `<div class="strip row sep"><span>${icon('date')} <b>Next 7 days</b> &nbsp; ${[...dates.map(v=>v[0]),due.length?due.length+' upcoming birthday'+(due.length===1?'':'s'):''].filter(Boolean).join(' · ')}</span>${btn('occasions','Plan reminders','','small ghost')}</div>`
}
function demoActivity(){
  for(const [i,p] of data.people.entries()){
    if(!p.activity)continue;
    const m=new Date(Date.parse(p.activity.last));m.setUTCDate(1);m.setUTCMonth(m.getUTCMonth()-1);
    Object.assign(p.activity,{sent:30+i,received:62-i,months:{[iso(m).slice(0,7)]:{days:10,mine:i%2?7:2,theirs:i%2?3:8}}});
    p.manual=true
  }
}
function queryHelp(){
  popup('Ask about your people',`<p>Pick a question to try it. Refine the results with the circle buttons or dropdowns. Saved lists remembers all of those filters.</p>
  ${questions.map(([title,words],i)=>`<button data-action="askExample" data-i="${i}" class="askExample"><b>${title}</b><span>${words}</span></button>`).join('')}
  <p class="note">Closeness is a measure of recent interaction. “Close earlier this year” means 8 or more active days in a past month this year. A month in a rolling filter means 30 days. Starts require at least three days with a known first sender. Older imports may need a refresh. Circles understands a limited set of English phrases.</p>`)
}
const questions=[
  ['Closest contacts','Top 10 friends I talk to the most'],
  ['Reconnect','Everyone I was close to earlier this year but haven’t spoken to in 3 months, except work and vendors'],
  ['First message','People who usually message me first'],
  ['My turn','Friends I usually text first'],
  ['Unfinished','Family and friends I haven’t wished a happy New Year'],
  ['Stay in touch','People with a score above 60 except vendors'],
  ['By region','Friends in Nigeria'],
  ['Birthdays','Birthdays in the next 7 days']
];
