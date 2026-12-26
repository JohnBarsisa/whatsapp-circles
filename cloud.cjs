'use strict';
// Desktop only. Fixed Meta host, sender and template. Never return credentials to the page.
const {normal}=require('./docs/core.js');
const crypto=require('node:crypto');
function gateway(env=process.env,request=fetch){
  const {CIRCLES_GRAPH_VERSION:version,CIRCLES_WABA_ID:waba,CIRCLES_PHONE_ID:phone,CIRCLES_TEMPLATE:template,CIRCLES_LANGUAGE:language,CIRCLES_META_TOKEN:token}=env;
  const configured=!!token&&/^v\d+\.\d+$/.test(version||'')&&[waba,phone].every(s=>/^\d{5,25}$/.test(s||''))&&/^[a-z0-9_]{1,512}$/.test(template||'')&&/^[a-z]{2,3}(_[A-Za-z]{2,4})?$/.test(language||'');
  const sent=new Set();
  async function graph(path,body){
    const result=await request('https://graph.facebook.com/'+version+'/'+path,{
      method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(12000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      ...(body?{body:JSON.stringify(body)}:{})
    });
    if(!result.ok)throw Error('Meta rejected the request');
    return result.json()
  }
  async function preview(){
    const [numbers,templates]=await Promise.all([
      graph(waba+'/phone_numbers?fields=id,display_phone_number,verified_name&limit=100'),
      graph(waba+'/message_templates?name='+template+'&fields=name,status,components,language,category&limit=100')
    ]);
    const me=numbers.data.find(x=>x.id===phone);
    const t=templates.data.find(x=>x.name===template&&x.status==='APPROVED'&&x.language===language);
    if(!me?.display_phone_number||!t||t.components.length!==1||t.components[0].type!=='BODY')return null;
    const text=t.components[0].text;
    if(!text||/[{}]/.test(text.replaceAll('{{1}}',''))||t.category!=='MARKETING')return null;
    const info={sender:me.display_phone_number,business:me.verified_name,template,language,text};
    const revision=crypto.createHash('sha256').update(JSON.stringify(info)).digest('hex');
    return {...info,revision}
  }
  return async input=>{
    if(!configured)return {error:'Business API is not configured. Set the connection variables on the Windows PC.'};
    if(!['preview','submit'].includes(input?.action))return {error:'Unknown request.'};
    let info;
    try{info=await preview()}catch{return {error:'Could not verify the business number and template with Meta. Check your token, API version and permissions.'}}
    if(!info)return {error:'Check the sender and approved marketing template. Use a single body with no variable or just {{1}}.'};
    if(input.action==='preview')return info;
    const {to,first,consent,approved,revision,occasion}=input;
    if(approved!==true||typeof consent!=='string'||!consent.trim()||typeof to!=='string'||!to||normal(to,'INT')!==to||!['Christmas','New Year','Birthday','Check-in','Custom'].includes(occasion)||info.revision!==revision)return {error:'The preview changed or confirmation is incomplete. Review again.'};
    const useName=info.text.includes('{{1}}');
    if(useName&&(typeof first!=='string'||!first.trim()||first.length>60||/[{}\x00-\x1F]|\s{4}/.test(first)))return {error:'Check the greeting name.'};
    const key=to+'|'+template+'|'+language;
    if(sent.has(key))return {error:'This template was already attempted for the number in this launcher session. Check WhatsApp before retrying.'};
    sent.add(key);
    const t={name:template,language:{code:language}};
    if(useName)t.components=[{type:'body',parameters:[{type:'text',text:first}]}];
    try{
      const r=await graph(phone+'/messages',{messaging_product:'whatsapp',to:to.slice(1),type:'template',template:t});
      if(r.messages?.[0]?.id)return {accepted:true}
    }catch{}
    return {error:'No confirmed acceptance. Check WhatsApp Manager. Circles will not retry.'}
  }
}
async function handle(req,res,api){
  res.setHeader('Content-Type','application/json');
  try{
    let body='';
    req.setEncoding('utf8');
    for await(const chunk of req){body+=chunk;if(body.length>4096)throw Error()}
    res.end(JSON.stringify(await api(JSON.parse(body))))
  }catch{res.statusCode=400;res.end('{"error":"Unable to handle request."}')}
}
module.exports={gateway,handle};
