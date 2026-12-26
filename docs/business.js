'use strict';
const jobs=new Map();
const businessGuide='https://github.com/JohnBarsisa/whatsapp-circles#business-setup';
function businessSetup(){
  const real=desktop&&!demo&&activeProfile==='Business';
  popup('WhatsApp Business API',`<p>${real?'Verify your configured sender and approved greeting with Meta.':'Use practice mode here to test the workflow. To send an approved template, open the Windows launcher with your own Meta Business credentials.'}</p>
    <div class="guideItem"><b>1 &nbsp; Choose your audience</b><p>Use the Business profile and tick individual contacts in People. Only include customers who agreed to this type of greeting. Review opt-outs before confirming.</p>
    <b>2 &nbsp; Review a template</b><p>Check the sender, each number and the exact text. This workflow uses a separate approved template, independent of your drafts.</p>
    <b>3 &nbsp; Confirm or schedule</b><p>Keep this tab and your PC awake until the scheduled time. Closing the tab ends the queue. A late job stops after two minutes. Mark opt-outs in Circles immediately. Inbound replies and delivery receipts are not monitored.</p></div>
    <div class="actions">${btn('practice','Practice with sample','people')+ (real?btn('verifyCloud','Verify with Meta','lock','primary'):'')}<a class="btn" rel="noopener noreferrer" target="_blank" href="${businessGuide}">Setup instructions ↗</a></div>
    <p id="cloudStatus" role="status"></p>`);
  modal.querySelector('[data-action=practice]').onclick=()=>businessPreview(false);
  if(real)modal.querySelector('[data-action=verifyCloud]').onclick=()=>businessPreview(true)
}
async function apiCloud(body){
  if(!desktop)throw Error('The local launcher is required.');
  const result=await fetch('./business',{method:'POST',headers:{'X-Circles':'local','Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
  if(!result.ok)throw Error('Check your launcher. Acceptance unknown.');
  return await result.json()
}
async function businessPreview(real){
  const status=$('#cloudStatus'),owner=data,occasion=eventName;
  const people=real?available().filter(p=>!seenFor(p,occasion)&&!p.multi):[{name:'Ada Example',phone:'Fictional contact',id:'sample'}];
  if(real&&(demo||activeProfile!=='Business'||!desktop||people.length!==chosen.size||!people.length||people.length>25)){
    status.textContent='Select 1–25 eligible recipients without prior marks or multiple-number flags for this occasion.';return
  }
  status.textContent='Verifying sender and template…';
  try{
    const info=real?await apiCloud({action:'preview'}):{business:'Sample business',sender:'Practice only',template:'sample_greeting',language:'en',text:'Happy New Year, {{1}}! Wishing you a joyful start to the year. Thank you for supporting our team.'};
    if(!status.isConnected)return;
    if(info.error){status.textContent=info.error;return}
    const entries=people.map(p=>{
      const first=Season.message('{first}',p,occasion);
      if(info.text.includes('{{1}}')&&!first)throw Error('Set a greeting name for each recipient first.');
      return {p,to:p.phone,first,period:Season.eventId(occasion)}
    });
    popup(real?'Review Business messages':'Practice · no messages will be sent',`<p>${esc(info.business)} · ${esc(info.sender)}<br>${esc(info.template)} · ${esc(info.language)} · ${real?occasion:'New Year'}</p>
      <div class="review">${entries.map(v=>`<div class="bizrow"><b>${esc(v.p.name)} · ${esc(v.to)}</b><p>${esc(info.text.replaceAll('{{1}}',()=>v.first))}</p></div>`).join('')}</div>
      <label>Opt-in source and date<input id="evidence" maxlength="120" placeholder="e.g. newsletter form, 18 Dec 2026" value="${real?'':'Fictional opt-in'}"></label>
      <label class="check"><input type="checkbox" id="permission">I have verified opt-in and checked opt-outs for every listed recipient.</label>
      <label>Optional time on this computer<input id="when" type="datetime-local"></label>
      <p class="note">${real?'Meta charges may apply. Blank time means send now. Keep this tab open.':'This simulation runs immediately without contacting Meta.'}</p>
      ${btn('submitCloud',real?'Confirm '+entries.length+' messages':'Run simulation','','primary')}<p role="status" id="outcome"></p>`);
    modal.querySelector('[data-action=submitCloud]').onclick=e=>{
      const consent=$('#evidence').value.trim(),out=$('#outcome');
      if(!consent||!$('#permission').checked){out.textContent='Verify consent and record its source and date.';return}
      if(!real){out.textContent='Practice complete. One greeting reviewed, zero sent. No progress marks changed.';return}
      const when=$('#when').value,at=when?Date.parse(when):Date.now();
      if(when&&(!Number.isFinite(at)||at<=Date.now())){out.textContent='Choose a future time.';return}
      if(entries.some(v=>jobs.has(v.to))){out.textContent='A number is already queued. Review Business activity.';return}
      if(!confirm('Send the displayed template from '+info.sender+' to '+entries.length+' recipients '+(when?'at '+new Date(at).toLocaleString():'now')+'?'))return;
      e.target.disabled=true;
      for(const v of entries)jobs.set(v.to,{...v,owner,occasion,at,consent,revision:info.revision,state:'Waiting'});
      chosen.clear();closePop();go('people');processJobs()
    }
  }catch(e){if(status.isConnected)status.textContent=e.message}
}
function jobPanel(){
  if(activeProfile!=='Business'||demo)return '';
  const rows=[...jobs.values()].filter(j=>j.owner===data);
  if(!rows.length)return '';
  return `<section class="guideItem"><b>Business activity · accepted does not confirm delivery</b>
    ${rows.map(j=>`<div class="row sep bizrow"><span>${esc(j.to)} · ${esc(j.state)}<small>${esc(new Date(j.at).toLocaleString())}</small></span>${j.state==='Waiting'?btn('cancelBusiness','Cancel','','small','data-id="'+j.p.id+'"'):''}</div>`).join('')}</section>`
}
function canRun(j,now){
  const p=j.owner.people.find(p=>p.id===j.p.id);
  return now-j.at<=120000&&p&&p.phone===j.to&&!p.mute&&!p.multi&&!p.occasions?.[j.period]&&Season.message('{first}',p,j.occasion)===j.first
}
function waiting(){return [...jobs.values()].some(j=>['Waiting','Submitting'].includes(j.state))}
let submitting=false;
async function processJobs(){
  if(submitting||!desktop||!jobs.size)return;
  submitting=true;
  try{
    for(const j of jobs.values()){
      if(j.state!=='Waiting'||j.at>Date.now())continue;
      if(!canRun(j,Date.now()))j.state='Stopped · late, changed or excluded';
      else{
        j.state='Submitting';
        try{
          const result=await apiCloud({action:'submit',to:j.to,first:j.first,consent:j.consent,approved:true,revision:j.revision,occasion:j.occasion});
          j.state=result.accepted?'Accepted by Meta':result.error||'Unknown · check Meta';
          if(result.accepted){
            j.p.occasions??={};j.p.occasions[j.period]='Done';
            j.p.businessLog??=[];j.p.businessLog.push({date:today(),consent:j.consent,occasion:j.period});
            for(const d of j.owner.drafts)if(d.id===j.p.id&&d.period===j.period)d.state='Done';
            if(j.owner===data)change();else if(spaces.get('Business')?.data===j.owner)spaces.get('Business').dirty=true
          }
        }catch{j.state='Unknown · check Meta before retrying'}
      }
      if(j.owner===data&&view==='people'&&!modal.open)render()
    }
  }finally{submitting=false}
}
if(desktop)setInterval(processJobs,3000);
