'use strict';
function writingControls(){
  return `<details class="writer"><summary>Writing assistant</summary>
    <p>Try a different tone for this circle. Only the occasion, circle and tone are used. Names are added afterwards.</p>
    <div class="inline">${select('voice','Greeting tone',{warm:'Warm',brief:'Short',formal:'Professional',faith:'Faith-based',catchup:'Reconnect'},'warm')}
      <button type="button" id="suggestText">Suggest wording</button>
      <button type="button" id="aiText">Use on-device AI</button></div>
    <small id="writerStatus" role="status">On-device AI requires a compatible browser and a downloaded model. Suggestions also work offline.</small></details>`
}
function localGreeting(event,tone,group){
  const intro=({'Birthday':'Happy birthday','New Year':'Happy New Year','Christmas':'Merry Christmas'})[event]||'Hello';
  const end=event==='New Year'?'in {year}':event==='Birthday'?'in your new year':'in the days ahead';
  const closing={
    warm:['Family','Close family'].includes(group)?'Sending my love to everyone at home. I’m grateful we have each other.':'I hope you find time for the people and things that bring you joy. Wishing you good health and plenty of laughter '+end+'.',
    brief:'Wishing you joy, good health and a peaceful week ahead.',
    formal:'My warmest wishes to you and your family. I wish you good health and continued success '+end+'.',
    faith:'I pray God gives you peace, strength and many reasons to give thanks '+end+'.',
    catchup:'It’s been a while and you crossed my mind today. How have you been? I’d love to catch up soon.'
  };
  return intro+', {first}! '+closing[tone]
}
function bindWriter(){
  const body=$('#body'),ai=$('#aiText'),status=$('#writerStatus');
  const options={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
  const apply=text=>{body.value=text;body.dispatchEvent(new Event('input'))};
  $('#suggestText').onclick=()=>{apply(localGreeting(editing.event,$('#voice').value,templateKey()));status.textContent='Suggested wording applied. Check the preview.'};
  const model=globalThis.LanguageModel;
  if(!model?.availability){ai.disabled=true;status.textContent='This browser has no on-device writing model. Use Suggest wording.';return}
  ai.onclick=async()=>{
    let session;
    const event=editing.event,key=templateKey(),tone=$('#voice').value,initial=body.value;
    ai.disabled=true;
    try{
      const ready=await model.availability(options);
      if(!body.isConnected)return;
      if(ready!=='available'){
        status.textContent=ready==='unavailable'?'On-device AI unavailable. Use Suggest wording.':'This device needs a model download. It can be several GB.';
        if(ready==='unavailable'||!confirm('Allow your browser to download its on-device model? This can use several GB of data.'))return
      }
      status.textContent='Preparing your suggestion on this device…';
      session=await model.create(options);
      if(!body.isConnected)return;
      const text=(await session.prompt(`Write just one ${tone} English greeting for ${event==='Custom'?'checking in':event} for ${key==='all'?'a contact':key}. Under 50 words. Begin with a greeting containing the exact placeholder {first}. No other placeholders, dates, names, invented events, links or sign-off. Only give the message.`)).trim();
      if(!body.isConnected||!editing||editing.event!==event||templateKey()!==key||initial!==body.value||tone!==$('#voice').value){status.textContent='Draft changed. Generate again to use the new settings.';return}
      if(!text.includes('{first}')||text.length>600||/[{}]|https?:/i.test(text.replaceAll('{first}','')))throw Error();
      apply(text);status.textContent='AI suggestion applied. Check details before using.'
    }catch{status.textContent='Could not generate a usable suggestion here. Try Suggest wording.'}
    finally{session?.destroy();ai.disabled=false}
  }
}
