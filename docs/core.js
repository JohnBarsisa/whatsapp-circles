'use strict';
const groups=['Close family','Family','Close friends','Friends','Acquaintances','Work','Unsorted','Vendors'];
const dayMs=86400000;
function today(){return new Date(Date.now()+3600000).toISOString().slice(0,10)}
function iso(d){return new Date(d).toISOString().slice(0,10)}
function dateGap(a,b){return Math.round((Date.parse(a)-Date.parse(b))/dayMs)}
function normal(raw,region='NG'){
  let s=raw.trim().replace(/^tel:/i,'').replace(/[\s().–-]/g,'').replace(/^00/,'+');
  if(region==='NG'&&/^0[789]\d{9}$/.test(s))s='+234'+s.slice(1);
  if(region==='GB'&&/^07\d{9}$/.test(s))s='+44'+s.slice(1);
  if(/^(234[789]|447)\d{9}$/.test(s))s='+'+s;
  if(!/^\+[1-9]\d{7,14}$/.test(s)||(/^\+234/.test(s)&&!/^\+234[789]\d{9}$/.test(s))||/^\+440/.test(s))return '';
  return s
}
function birthday(x=''){
  const m=x.trim().match(/^(?:\d{4}-?|--)?(\d\d)-?(\d\d)$/);
  if(!m)return '';
  const b=m[1]+'-'+m[2], t=Date.parse('2000-'+b);
  return Number.isFinite(t)&&iso(t).endsWith(b)?b:''
}
function nextDate(b,now=today()){
  if(!birthday(b))return '';
  for(let i=+now.slice(0,4);i<+now.slice(0,4)+9;i++){
    let d=i+'-'+b;
    if(d>=now&&iso(d)===d)return d
  }
}
function parseCards(text,region){
  let cards=text.replace(/\r?\n[ \t]/g,'').split(/BEGIN:VCARD/i).slice(1),rows=[],skipped=0,extra=0,invalid=0;
  const decode=v=>v.replace(/\\([nN,;\\])/g,(_,c)=>/[nN]/.test(c)?' ':c).trim();
  for(const card of cards){
    let name='',fallback='',phones=[],b='';
    for(const line of card.split(/\r?\n/)){
      const i=line.indexOf(':');if(i<1)continue;
      let k=line.slice(0,i).split(';')[0].split('.').pop().toUpperCase(),v=line.slice(i+1).trim();
      if(k==='END')break;
      if(k==='FN')name=decode(v);
      if(k==='N')fallback=decode(v.split(';').slice(0,2).reverse().join(' '));
      if(k==='TEL'){let p=normal(v,region);if(p)phones.push(p);else invalid++}
      if(k==='BDAY')b=birthday(v);
    }
    name=(name||fallback).slice(0,120);
    phones=[...new Set(phones)];
    if(!name||!phones.length){skipped++;continue}
    if(phones.length>1)extra++;
    for(let phone of phones)rows.push({name,phone,b,group:'Unsorted',nick:'',mute:false,activity:null,multi:phones.length>1})
  }
  return {rows,skipped,extra,invalid}
}
function chat(text,order,now=today()){
  const authors=new Set(),days=new Set();let count=0,last='';
  for(const l of text.replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g,'').split(/\r?\n/)){
    let m=l.match(/^\s*\[?(\d{1,4})[.\/-](\d{1,2})[.\/-](\d{1,4})[,\s]+(\d{1,2}):(\d{2})(?::\d\d)?(?:\s*[ap]\.?m\.?)?\s*(?:\]|[-–])\s*([^:]{1,100}):(?:\s|$)/i);
    if(!m)continue;
    let [day,month,year]=m.slice(1,4).map(Number);
    if(m[1].length===4)[day,year]=[year,day];else if(order==='MDY')[day,month]=[month,day];
    if(year<100)year+=2000;
    const d=[year,String(month).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
    if(year<2009||d>now||!Number.isFinite(Date.parse(d))||iso(d)!==d||+m[4]>23||+m[5]>59)continue;
    authors.add(m[6].trim());if(authors.size>2)throw Error('More than two senders detected. Use a one-to-one chat.');
    count++;if(d>last)last=d;
    if(dateGap(now,d)<90)days.add(d);
  }
  if(!count)throw Error('No matching messages. Check date order and use the extracted .txt file.');
  return {last,days:[...days].sort(),count}
}
function stats(p,now=today()){
  let a=p.activity;
  return {days:a?a.days.filter(d=>dateGap(now,d)<90&&d<=now).length:0,age:a?dateGap(now,a.last):Infinity,until:p.b?dateGap(nextDate(p.b,now),now):Infinity}
}
function match(p,f,now=today()){
  const s=stats(p,now);
  return (!f.groups.length||f.groups.includes(p.group))&&
    [p.name,p.nick,p.phone].join(' ').toLowerCase().includes(f.q.trim().toLowerCase())&&
    (typeof Bulk!=='undefined'&&Bulk.pattern(p.activity,now)===f.activity||({any:true,recent:s.age<30,regular:s.days>=8,quiet:s.age>=90&&!!p.activity,unknown:!p.activity,known:!!p.activity})[f.activity])&&
    ({any:true,today:s.until===0,week:s.until<7,fortnight:s.until<=14,month:s.until<30,known:!!p.b,missing:!p.b})[f.birth]&&
    ({all:true,ready:!p.mute,muted:p.mute})[f.status]
}
function fill(body,p){
  return body.replace(/\{(first|name)\}/g,(_,k)=>k==='name'?p.name:(p.nick||p.name.split(/\s+/)[0]))
}
function wa(phone,msg){
  if(!phone.startsWith('+')||normal(phone)!==phone||!msg.trim())throw Error('Review number and message.');
  return 'https://wa.me/'+phone.slice(1)+'?text='+encodeURIComponent(msg)
}
function calendar(items){
  const escape=s=>s.replace(/\\/g,'\\\\').replace(/[\r\n]+/g,' ').replace(/[;,]/g,'\\$&');
  const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Circles//Greetings//EN','CALSCALE:GREGORIAN'];
  for(const {title,b,id} of items){
    const date=nextDate(b).replaceAll('-','');
    lines.push('BEGIN:VEVENT','UID:'+id+'@circles.invalid','DTSTAMP:'+stamp,'DTSTART:'+date+'T080000Z','DURATION:PT15M','RRULE:FREQ=YEARLY','CLASS:PRIVATE','SUMMARY:'+escape(title),'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:Review your greeting','END:VALARM','END:VEVENT')
  }
  lines.push('END:VCALENDAR');
  return lines.map(line=>{let out='',size=0;for(const c of line){const n=new TextEncoder().encode(c).length;if(size+n>74){out+='\r\n ';size=1}size+=n;out+=c}return out}).join('\r\n')+'\r\n'
}
const bytes=n=>crypto.getRandomValues(new Uint8Array(n));
async function vaultKey(password,salt){
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function pack(data,password){
  const salt=bytes(16),iv=bytes(12),k=await vaultKey(password,salt);
  const coded=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(data)));
  return new Blob(['CIR1',salt,iv,coded],{type:'application/octet-stream'})
}
async function unpack(file,password){
  let v=new Uint8Array(await file.arrayBuffer());
  if(new TextDecoder().decode(v.slice(0,4))!=='CIR1')throw Error('Invalid file');
  const k=await vaultKey(password,v.slice(4,20));
  const result=await crypto.subtle.decrypt({name:'AES-GCM',iv:v.slice(20,32)},k,v.slice(32));
  return JSON.parse(new TextDecoder().decode(result))
}
if(typeof module!=='undefined')module.exports={today,dateGap,iso,normal,birthday,nextDate,parseCards,chat,stats,match,fill,wa,calendar,pack,unpack};
