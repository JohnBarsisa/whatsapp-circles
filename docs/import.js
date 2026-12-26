'use strict';
const desktop=!!document.querySelector('meta[name="circles-desktop"]');
const packageLink='https://github.com/JohnBarsisa/whatsapp-circles/archive/refs/heads/main.zip';
const guideLink='https://github.com/JohnBarsisa/whatsapp-circles#on-windows';
const patterns=['Frequent','Regular','Occasional','One-sided','Dormant','Unknown'];
const asNum=n=>Number(n||0).toLocaleString('en-GB');
const bulkSummary=a=>a&&Number.isSafeInteger(a.sent)?`<div class="metrics"><div><b>${asNum(a.count)}</b>Records</div><div><b>${asNum(a.sent)}</b>Sent</div><div><b>${asNum(a.received)}</b>Received</div></div><small>${esc(a.first)} to ${esc(a.last)} · ${esc(Bulk.pattern(a))}${a.count>a.sent+a.received?' · '+asNum(a.count-a.sent-a.received)+' unknown direction':''}</small>`:'';
let batchView=null;
function clearImport(){if(cancelScan)cancelScan();batchView=null;modal.classList.remove('wide')}
function openImport(){
  clearImport();
  modal.classList.add('wide');
  popup('Import WhatsApp chats',`<p>Import into the ${activeProfile} profile. Review suggested circles before applying them. ${demo?'Importing replaces the sample.':''}</p>
  <div class="routes">
    <section class="route">
      ${activeProfile==='Business'?'<h3>Business contacts</h3><p>Use a compatible CSV or import contact cards from People. Direct iPhone backup reading is for the Personal profile.</p>':`<span class="eyebrow">Read on this device</span><h3>iPhone backup</h3>
      <p>On a computer, choose the device folder containing <b>Manifest.db</b> from a completed Apple Devices backup. Chrome and Edge support the folder picker.</p>
      ${btn('folder','Choose backup folder','upload','primary')}
      <p class="note">Personal WhatsApp only. Files stay on this device. A folder grant is read-only. Encrypted backup? Keep it encrypted and use CSV.</p>
      <details><summary>Other backup options</summary>
      <label>Standalone ChatStorage.sqlite<input id="dbFile" type="file" multiple></label><small>Only use a complete snapshot with no separate journal.</small>
      ${btn('standalone','Read database','','small')}
      ${desktop?btn('readBackup','Windows file picker','upload'): `<a class="btn" href="${packageLink}" rel="noreferrer" target="_blank">Windows launcher</a>`}</details>
      <a target="_blank" rel="noreferrer" href="${guideLink}">Find my backup on Windows</a>`}
    </section>
    <section class="route">
      <span class="eyebrow">Browser import</span><h3>iMazing CSV</h3>
      <p>Select one combined file or multiple non-overlapping WhatsApp exports. Keep the header row.</p>
      <label>CSV files<input id="csvs" type="file" multiple accept=".csv,.tsv,text/csv"></label>
      <div class="grid"><label>Date order${select('csvOrder','Date order',{DMY:'Day first',MDY:'Month first'},'DMY')}</label>
      <label>Local phones${select('csvRegion','Local phones',{NG:'Nigeria',GB:'UK',INT:'Intl. only'},'NG')}</label></div>
      ${btn('readCSV','Analyse files','arrow','primary')}
    </section>
  </div>
  <p class="note">Processing stays on your device. Dates, counts and names are used for suggestions. Group chats and status feeds are excluded when identifiable. CSV exports can contain private messages. Keep them out of public folders.</p>
  <div id="progress" role="status"></div>`)
}
async function readBatch(mode){
  const status=$('#progress');
  const lock=v=>modal.querySelectorAll('.route button').forEach(b=>b.disabled=v);
  lock(true);$('#err').textContent='';
  try{
    let batch;const source=mode==='refresh'?sources.get(data):{};
    if(mode==='folder'||mode==='refresh'||mode==='standalone'){batch=await browserBackup(mode,status,source)}else if(mode==='readBackup'){
      if(!desktop)throw Error('Open the Windows launcher first.');
      status.textContent='Choose the database in the Windows dialog. Large backups can take several minutes.';
      const res=await fetch('./read-backup',{method:'POST',headers:{'X-Circles':'local'},cache:'no-store'});
      if(!res.ok)throw Error('The local reader is busy or disconnected. Check the launcher window.');
      batch=await res.json();
      if(batch.cancelled){status.textContent='No file chosen.';return}
      if(batch.error)throw Error(batch.error)
    }else{
      const files=Array.from($('#csvs').files);
      const options={order:$('#csvOrder').value,region:$('#csvRegion').value};
      batch=await Bulk.readCSV(files,options,n=>{
        if(!status.isConnected)throw Error('Cancelled.');
        status.textContent='Reading metadata · '+n+'%'
      })
    }
    if(!status.isConnected)return;
    const rows=Bulk.prepare(batch,demo?[]:data.people);
    if(!demo)Season.learn(rows,data.people);
    if(!rows.length)throw Error(`No usable direct chats. ${batch.counts.groups} groups or feeds, ${batch.counts.unresolved} unresolved chats, ${batch.counts.invalid} invalid rows. Check date order and the export format.`);
    batchView={rows,source,mode,counts:batch.counts,scope:'all',query:'',page:0};
    openReview()
  }catch(e){if(status.isConnected){status.textContent='';$('#err').textContent=e.name==='AbortError'?'No folder selected.':e.name==='NotAllowedError'?'Folder access was declined. Choose a backup you trust or use CSV.':e.message}}
  finally{if(status.isConnected)lock(false)}
}
function openReview(){
  const {rows,counts:c}=batchView;
  const flagged=rows.filter(x=>x.verify).length,unknown=rows.filter(x=>x.activity.sent+x.activity.received<x.activity.count).length;
  popup('Review suggested circles',`<div class="metrics">
  <div><b>${asNum(rows.length)}</b>Direct candidates</div><div><b>${asNum(flagged)}</b>Check manually</div><div><b>${asNum(c.groups)}</b>Groups / feeds</div></div>
  <p class="note">${asNum(c.rows)} records read · ${asNum(c.invalid)} invalid dates or rows · ${asNum(c.unresolved)} unresolved chats skipped · ${asNum(c.duplicates)} duplicates by ID · ${asNum(c.system)} system rows ignored. ${unknown?asNum(unknown)+' chats have unknown directions.':''}</p>
  <p class="note">Check names, numbers and dates. Flagged rows start unchecked. Include this page selects visible rows with numbers. Selection replaces previous activity for matching numbers. Your existing circles and exclusions stay in place unless you change the circle here. Uncheck any group that looks like a person.</p>
  <div class="toolbar"><input type="search" aria-label="Find chats" placeholder="Find a name or number" id="batchFind">
  ${select('batchScope','Review filter',{all:'All candidates',check:'Check manually',new:'New people',existing:'Already saved',selected:'Selected only'},'all')}
  ${btn('batchNone','Clear all','','small')+btn('batchSafe','Select matched','','small')}</div>
  <div id="batchRows"></div><div class="row sep" id="batchPager"></div>
  <div class="row sep applyBar"><strong id="selectedCount"></strong>${btn('applyBulk','Apply import','arrow','primary')}</div>`);
  $('#batchFind').oninput=e=>{batchView.query=e.target.value.toLowerCase().trim();batchView.page=0;renderBatch()};
  $('#batchScope').onchange=e=>{batchView.scope=e.target.value;batchView.page=0;renderBatch()};
  $('#batchRows').onchange=reviewChange;renderBatch();modal.scrollTop=0
}
function reviewChange(e){
  const {row,kind}=e.target.dataset;
  if(row===undefined)return;
  const r=batchView.rows[+row];
  if(kind==='group'){r.group=e.target.value;r.edited=true;e.target.nextElementSibling.textContent='Your correction'}
  if(kind==='pick')r.selected=e.target.checked;
  if(kind==='number'){
    const n=Bulk.phone(e.target.value);
    if(!n){e.target.setCustomValidity('Enter a full international phone number.');e.target.reportValidity();r.selected=false;r.phone=''}
    else{e.target.setCustomValidity('');r.phone=n;e.target.value=n;r.selected=false}
    const checkbox=$('#pick'+row);checkbox.disabled=!n;checkbox.checked=false
  }
  selectionLabel()
}
function selectionLabel(){
  const n=batchView.rows.filter(r=>r.selected).length;
  $('#selectedCount').textContent=asNum(n)+' selected';
  $('[data-action="applyBulk"]').disabled=!n
}
function renderBatch(){
  const v=batchView,per=25;
  const arr=v.rows.map((r,i)=>({r,i})).filter(({r})=>[r.name,r.phone].join(' ').toLowerCase().includes(v.query)&&({all:true,selected:r.selected,check:r.verify,existing:!!r.prior,new:!r.prior})[v.scope]);
  const pages=Math.max(1,Math.ceil(arr.length/per));v.page=Math.min(pages-1,v.page);
  v.visible=arr.slice(v.page*per,(v.page+1)*per);
  $('#batchRows').innerHTML=v.visible.map(({r,i})=>{
    const a=r.activity;
    return `<div class="batchrow">
    <input type="checkbox" id="pick${i}" data-row="${i}" data-kind="pick" aria-label="Include ${esc(r.name)}" ${r.selected?'checked':''} ${r.phone?'':'disabled'}>
    <div class="break"><strong>${esc(r.name)}</strong> ${r.verify?'<span class="pill c1">Check</span>':''}
    ${!r.phone||r.customNumber?`<input type="tel" data-kind="number" data-row="${i}" placeholder="+country code and number" aria-label="Missing number for ${esc(r.name)}" value="${esc(r.phone)}">`:`<small>${esc(r.phone)}${r.prior?' · Existing':''}${r.prior?.mute?' · Excluded':''}</small>`}
    <small>${r.pattern} · ${asNum(a.count)} total · ${asNum(a.sent)} sent · ${asNum(a.received)} received</small>
    <small>${esc(a.first)} – ${esc(a.last)} · ${a.days.length} day${a.days.length===1?'':'s'} active in 90</small></div>
    <div><select data-row="${i}" data-kind="group" aria-label="Circle for ${esc(r.name)}">${opts(groupsObj,r.group)}</select><small>${esc(r.edited?'Your correction':r.locked?'Your existing circle':r.reason)}</small></div>
    </div>`
  }).join('')||'<p>No matches in this view.</p>';
  $('#batchRows').scrollTop=0;
  $('#batchPager').innerHTML=btn('batchBack','Previous','','small',v.page?'':'disabled')+`<small>${v.page+1} / ${pages} · ${arr.length} chats</small>`+btn('batchPage','Include this page','','small',arr.length?'':'disabled')+btn('batchNext','Next','','small',v.page+1<pages?'':'disabled');
  selectionLabel()
}
function bulkAction(a){
  if(a==='bulk')openImport();
  else if(['folder','standalone','readBackup','readCSV'].includes(a))return readBatch(a);
  else if(a==='batchNone'||a==='batchSafe'){
    for(const r of batchView.rows)r.selected=a==='batchSafe'&&!r.verify&&!!r.phone;
    renderBatch()
  }else if(a==='batchPage'){
    for(const {r} of batchView.visible)if(r.phone)r.selected=true;
    renderBatch()
  }else if(a==='batchNext'||a==='batchBack'){batchView.page+=a==='batchNext'?1:-1;renderBatch()}
  else if(a==='applyBulk'){
    const n=batchView.rows.filter(r=>r.selected).length;
    const merged=Bulk.merge(demo?[]:data.people,batchView.rows);
    if(demo)start();
    if(batchView.source.dir)sources.set(data,batchView.source);else sources.delete(data);
    data.snapshot={date:today(),count:n,label:batchView.source.dir?'iPhone backup':batchView.mode==='readCSV'?'CSV':'Database'};
    data.people=merged;chosen.clear();f=defaults();limit=80;done();
    notify(`${n} chats applied. Save an encrypted list before closing.`)
  }
}
