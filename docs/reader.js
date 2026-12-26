'use strict';
if(typeof module==='undefined')importScripts('./signals.js');
const trend=typeof module==='undefined'?Signals:require('./signals.js');
// Narrow read-only SQLite 3 table walker. Only projects fields needed for conversation statistics.
// Runs in a dedicated worker. No SQL execution, attachments, ZTEXT or third party scripts.
const requireValid=(ok,msg='Unsupported or incomplete SQLite snapshot. Use a completed backup or CSV.')=>{if(!ok)throw Error(msg)};
const utf=new TextDecoder();
function tableColumns(sql){
  const text=sql.slice(sql.indexOf('(')+1,sql.lastIndexOf(')'));
  let quote='',depth=0,start=0,columns=[];
  for(let i=0;i<=text.length;i++){
    const ch=text[i]||',';
    if(quote){if(ch===quote)quote='';continue}
    if('"`[\\\''.includes(ch)){quote=ch==='['?']':ch;continue}
    if(ch==='(')depth++;
    if(ch===')')depth--;
    if(ch===','&&!depth){
      const d=text.slice(start,i).trim();start=i+1;
      if(/^(primary|unique|foreign|check|constraint)\b/i.test(d))continue;
      let m=d.match(/^["`\[]?(\w+)/);requireValid(m);columns.push(m[1].toUpperCase())
    }
  }
  return columns
}
function variable(b,p){
  let val=0;
  for(let n=0;n<9;n++){
    requireValid(p<b.length);
    let v=b[p++];
    val=n===8?val*256+v:val*128+(v&127);
    if(v<128||n===8)return [val,p]
  }
}
function u16(b,i){return b[i]*256+b[i+1]}
function u32(b,i){return u16(b,i)*65536+u16(b,i+2)}
function database(source){
  const head=source.read(0,100);
  requireValid(utf.decode(head.subarray(0,16))==='SQLite format 3\0','Encrypted or unreadable database. Keep encryption enabled. Use a WhatsApp CSV from your backup software.');
  let size=u16(head,16);if(size===1)size=65536;
  const usable=size-head[20],total=source.size/size;
  requireValid(size>=512&&size<=65536&&!(size&(size-1))&&usable>=480&&Number.isInteger(total)&&total>0);
  const decoder=new TextDecoder(({1:'utf-8',2:'utf-16le',3:'utf-16be'})[u32(head,56)]||'utf-8');
  function page(n){requireValid(n>=1&&n<=total);return source.read((n-1)*size,size)}
  function project(b,p,fields){
    const [length,k]=variable(b,p),[rowid,at]=variable(b,k);
    requireValid(length>0&&length<=source.size);
    const m=Math.floor((usable-12)*32/255)-23;
    const x=m+((length-m)%(usable-4));
    let local=length<=usable-35?length:x<=usable-35?x:m;
    requireValid(at+local<=usable);
    let payload=b.subarray(at,at+local),next=u32(b,at+local),parts=[];
    // Follow overflow pages only if a selected field lies beyond the local prefix.
    function region(off,len){
      requireValid(off+len<=length&&len<=1048576&&off>=0);
      if(off+len<=local)return payload.subarray(off,off+len);
      const out=new Uint8Array(len);let i=0;
      while(i<len){
        let src=payload,offset=off+i;
        if(offset>=local){
          const n=Math.floor((offset-local)/(usable-4));
          requireValid(n<Math.min(65536,total));
          while(parts.length<=n){const part=page(next);next=u32(part,0);parts.push(part.subarray(4,usable))}
          src=parts[n];offset=(offset-local)%(usable-4)
        }
        const cnt=Math.min(len-i,src.length-offset);
        requireValid(cnt>0);out.set(src.subarray(offset,offset+cnt),i);i+=cnt
      }
      return out
    }
    let [h,pos]=variable(payload,0);requireValid(h<=65536&&h<=length);
    const hdr=region(0,h),out=Object.create(null);
    let off=h;
    for(let i=0;pos<h;i++){
      let type;[type,pos]=variable(hdr,pos);
      let len=type<12?[0,1,2,3,4,6,8,8,0,0,0,0][type]:Math.floor((type-12)/2);
      requireValid(off+len<=length);
      const name=fields[i];
      if(name){
        let value=null;
        if(type===0&&name==='Z_PK')value=rowid;
        if(type===8||type===9)value=type-8;
        if(type>=1&&type<=7){
          const v=region(off,len);
          if(type===7)value=new DataView(v.buffer,v.byteOffset,8).getFloat64(0);
          else{value=v[0]>127?-1:0;for(const byte of v)value=value*256+byte}
        }
        if(type>=13&&type%2===1)value=decoder.decode(region(off,Math.min(name==='sql'?1048576:4096,len)));
        out[name]=value
      }
      off+=len
    }
    return out
  }
  function walk(root,fields,fn){
    const todo=[root],visited=new Set();
    while(todo.length){
      const n=todo.pop();requireValid(!visited.has(n));visited.add(n);
      const b=page(n),at=n===1?100:0,leaf=b[at]===13;
      requireValid(leaf||b[at]===5,'This table format is unsupported. Please use CSV.');
      const count=u16(b,at+3),p=at+(leaf?8:12);
      requireValid(p+count*2<=usable);
      if(!leaf)todo.push(u32(b,at+8));
      for(let j=count-1;j>=0;j--){
        const offset=u16(b,p+j*2);requireValid(offset>=p+count*2&&offset<usable);
        if(!leaf)todo.push(u32(b,offset));
        else fn(project(b,offset,fields))
      }
    }
  }
  const tables=new Map();
  walk(1,['type','name',null,'root','sql'],r=>{if(r.type==='table'&&r.sql)tables.set(String(r.name).toUpperCase(),r)});
  return (name,required,optional,fn)=>{
    const t=tables.get(name);
    requireValid(t,'Expected '+name+' in this database. Choose the correct backup or use CSV.');
    const cols=tableColumns(t.sql);
    requireValid(required.every(c=>cols.includes(c))&&!/WITHOUT\s+ROWID/i.test(t.sql),'Unsupported backup schema. Use the CSV importer.');
    const needed=new Set([...required,...optional]);
    walk(t.root,cols.map(c=>needed.has(c)?c:null),fn)
  }
}
function manifest(source,progress=()=>{}){
  const db=database(source);let file='',wal='',count=0;
  db('FILES',['FILEID','DOMAIN','RELATIVEPATH'],[],r=>{
    if(++count%20000===0)progress('Checking the backup index · '+count.toLocaleString()+' files');
    if(String(r.DOMAIN).toLowerCase()!=='appdomaingroup-group.net.whatsapp.whatsapp.shared')return;
    if(String(r.RELATIVEPATH).toLowerCase()==='chatstorage.sqlite')file=r.FILEID;
    if(String(r.RELATIVEPATH).toLowerCase()==='chatstorage.sqlite-wal')wal=r.FILEID
  });
  requireValid(/^[a-f0-9]{40}$/i.test(file),'No supported personal WhatsApp database found in this backup. Try a different backup or CSV.');
  requireValid(!wal||/^[a-f0-9]{40}$/i.test(wal));return {file,wal}
}
function scan(source,now,progress=()=>{}){
  const db=database(source),sessions=new Map(),counts={rows:0,invalid:0,groups:0,duplicates:0,system:0,unresolved:0};
  db('ZWACHATSESSION',['Z_PK','ZCONTACTJID'],['ZPARTNERNAME'],r=>{
    const jid=String(r.ZCONTACTJID||''),m=jid.match(/^([1-9]\d{7,14})(?::\d+)?@(?:s\.whatsapp\.net|c\.us)$/i);
    if(/@(g\.us|broadcast|newsletter)$/i.test(jid)){counts.groups++;return}
    const phone=m?'+'+m[1]:'',name=String(r.ZPARTNERNAME||'').trim().slice(0,120);
    if(!phone&&(!name||!/@lid$/i.test(jid))){counts.unresolved++;return}
    sessions.set(r.Z_PK,{phone,name:name||phone,uncertain:!phone,source:'backup',activity:{count:0,sent:0,received:0,first:'',last:'',days:new Set()}})
  });
  const firstDay=new Date(Date.parse(now)-89*86400000).toISOString().slice(0,10);
  db('ZWAMESSAGE',['ZCHATSESSION','ZISFROMME','ZMESSAGEDATE'],[],r=>{
    if(++counts.rows%20000===0)progress('Counting conversations · '+counts.rows.toLocaleString()+' records');
    const t=sessions.get(r.ZCHATSESSION)?.activity;if(!t)return;
    if(![0,1].includes(r.ZISFROMME)){counts.system++;return}
    const ts=r.ZMESSAGEDATE;
    if(!Number.isFinite(ts)||ts<252460800||ts>6000000000){counts.invalid++;return}
    const d=new Date((ts+978307200+3600)*1000).toISOString().slice(0,10);
    if(d>now){counts.invalid++;return}
    trend.track(t,d,r.ZISFROMME?'out':'in',ts,now);t.count++;if(r.ZISFROMME)t.sent++;else t.received++;
    if(!t.first||d<t.first)t.first=d;if(t.last<d)t.last=d;if(d>=firstDay)t.days.add(d)
  });
  const entries=[...sessions.values()].filter(x=>x.activity.count);
  for(const x of entries){x.activity.days=[...x.activity.days].sort();trend.final(x.activity)}
  return {entries,counts}
}
function fileSource(file){
  const fr=new FileReaderSync(),cache=new Map(),chunk=1024*1024;
  return {size:file.size,read(off,n){
    const z=Math.floor(off/chunk)*chunk;
    if(!cache.has(z)){
      if(cache.size>=12)cache.delete(cache.keys().next().value);
      cache.set(z,new Uint8Array(fr.readAsArrayBuffer(file.slice(z,z+chunk))))
    }
    const b=cache.get(z).subarray(off-z,off-z+n);requireValid(b.length===n);return b
  }}
}
if(typeof module!=='undefined')module.exports={manifest,scan,tableColumns};
else self.onmessage=({data})=>{
  try{
    const src=fileSource(data.file),report=progress=>self.postMessage({progress});
    const result=data.task==='index'?manifest(src,report):scan(src,data.now,report);
    self.postMessage({result})
  }catch(err){self.postMessage({error:err.message||'Backup read failed.'})}
};
