'use strict';
const Signals=require('./docs/signals.js');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const Bulk=require('./docs/bulk.js'),{today,iso}=require('./docs/core.js');
const dbHeader='SQLite format 3\0';
class ImportError extends Error {}
function ensure(condition,msg){if(!condition)throw new ImportError(msg)}
function plainFile(file){
  ensure(fs.existsSync(file)&&fs.lstatSync(file).isFile(),'Missing backup file. Choose a completed backup or use iMazing CSV.');
  const b=Buffer.alloc(20),fd=fs.openSync(file,'r');
  try{fs.readSync(fd,b,0,b.length,0)}finally{fs.closeSync(fd)}
  ensure(b.toString('ascii',0,16)===dbHeader,'Encrypted or unreadable backup. Keep encryption on. Open the backup in iMazing with your password and export WhatsApp as CSV.');
  return b[18]===2||b[19]===2
}
function withDb(file,wal,work){
  const walMode=plainFile(file);
  let tmp,db;
  try{
    // Only a copy may acquire a WAL index. Never open a live device database.
    let target=file;
    if(walMode||(wal&&fs.existsSync(wal))){
      if(wal&&fs.existsSync(wal))ensure(fs.lstatSync(wal).isFile(),'Unexpected journal. Choose a finished backup.');
      tmp=fs.mkdtempSync(path.join(os.tmpdir(),'circles-'));
      target=path.join(tmp,'snapshot.sqlite');
      fs.copyFileSync(file,target);if(wal&&fs.existsSync(wal))fs.copyFileSync(wal,target+'-wal')
    }
    db=new DatabaseSync(target,{readOnly:true,allowExtension:false,enableDoubleQuotedStringLiterals:false});
    db.exec('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON; PRAGMA temp_store=MEMORY;');
    return work(db)
  }finally{
    try{db?.close()}finally{if(tmp)fs.rmSync(tmp,{force:true,recursive:true})}
  }
}
function hasTable(db,name){
  return !!db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND lower(name)=lower(?) AND sql NOT LIKE 'CREATE VIRTUAL%'").get(name)
}
function locate(file){
  const dir=path.dirname(file);
  return withDb(file,file+'-wal',db=>{
    ensure(hasTable(db,'Files'),'Unsupported backup index. Choose Manifest.db in the device backup folder.');
    const list=db.prepare("SELECT fileID,relativePath FROM Files WHERE lower(domain)='appdomaingroup-group.net.whatsapp.whatsapp.shared' AND lower(relativePath) IN ('chatstorage.sqlite','chatstorage.sqlite-wal')").all();
    function get(suffix){
      const item=list.find(i=>i.relativePath.toLowerCase()==='chatstorage.sqlite'+suffix);
      if(!item)return null;
      const key=item.fileID;
      ensure(typeof key==='string'&&/^[a-f0-9]{40}$/i.test(key),'Unsupported backup file identifier.');
      const bucket=path.join(dir,key.slice(0,2)),dest=fs.existsSync(bucket)?path.join(bucket,key):path.join(dir,key);
      ensure(fs.existsSync(dest)&&!fs.lstatSync(dest).isSymbolicLink()&&!path.relative(fs.realpathSync(dir),fs.realpathSync(dest)).startsWith('..'),'Backup is incomplete. Try a finished backup or export a CSV.');
      return dest
    }
    const chat=get('');
    ensure(chat,'No personal WhatsApp ChatStorage.sqlite found. Check the device and backup date, or export WhatsApp CSV.');
    return {chat,wal:get('-wal')}
  })
}
function extract(file,now=today()){
  const filename=path.basename(file).toLowerCase();
  ensure(filename==='manifest.db'||filename==='chatstorage.sqlite','Choose Manifest.db or a readable copy of ChatStorage.sqlite.');
  const {chat,wal}=filename==='manifest.db'?locate(file):{chat:file,wal:file+'-wal'};
  return withDb(chat,wal,db=>{
    ensure(hasTable(db,'ZWAMESSAGE')&&hasTable(db,'ZWACHATSESSION'),'Unsupported WhatsApp database. Use the CSV route.');
    const cols=t=>db.prepare('PRAGMA table_info('+t+')').all().map(r=>r.name.toUpperCase());
    const mc=cols('ZWAMESSAGE'),sc=cols('ZWACHATSESSION');
    ensure(['ZCHATSESSION','ZMESSAGEDATE','ZISFROMME'].every(k=>mc.includes(k))&&sc.includes('ZCONTACTJID')&&sc.includes('Z_PK'),'This WhatsApp database version needs the CSV route.');
    const counts={rows:0,invalid:0,groups:0,unresolved:0,duplicates:0,system:0};
    const sessions=new Map();
    const nameColumn=sc.includes('ZPARTNERNAME')?'ZPARTNERNAME':"''";
    for(const r of db.prepare('SELECT Z_PK AS pk, ZCONTACTJID AS jid, '+nameColumn+' AS label FROM ZWACHATSESSION').iterate()){
      const jid=String(r.jid||''),m=jid.match(/^(\d+)(?::\d+)?@(?:s\.whatsapp\.net|c\.us)$/i);
      if(/@(g\.us|broadcast|newsletter)$/i.test(jid)){counts.groups++;continue}
      const phone=m?Bulk.phone('+'+m[1]):'';
      const name=String(r.label||'').trim().slice(0,120);
      if(!phone&&(!/@lid$/i.test(jid)||!name)){counts.unresolved++;continue}
      sessions.set(r.pk,{phone,name:name||phone,uncertain:!phone,t:Bulk.tally()})
    }
    // Core Data timestamps count seconds from 2001-01-01 UTC. Apply UTC+1 for WAT.
    for(const r of db.prepare('SELECT ZCHATSESSION AS chat, ZMESSAGEDATE AS stamp, ZISFROMME AS mine FROM ZWAMESSAGE').iterate()){
      counts.rows++;
      const x=sessions.get(r.chat);if(!x)continue;
      if(![1,0].includes(r.mine)){counts.system++;continue}
      if(typeof r.stamp!=='number'||!Number.isFinite(r.stamp)||r.stamp<252460800||r.stamp>6000000000){counts.invalid++;continue}
      const d=iso((r.stamp+978307200+3600)*1000);
      if(d>now){counts.invalid++;continue}
      Bulk.add(x.t,d,r.mine?'out':'in',now);Signals.track(x.t,d,r.mine?'out':'in',r.stamp,now)
    }
    const entries=[];
    for(const {phone,name,uncertain,t} of sessions.values()){
      if(t.count)entries.push({phone,name,uncertain,activity:Bulk.finish(t),source:'backup'})
    }
    return {entries,counts}
  })
}
module.exports={extract,ImportError};
