'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const Reader=require('./docs/reader.js'),Season=require('./docs/season.js'),Bulk=require('./docs/bulk.js');
const now='2026-12-25',id='af'.repeat(20);
const {extract}=require('./backup.cjs');
const load=file=>{
  const bytes=fs.readFileSync(file);
  return {size:bytes.length,read:(off,len)=>bytes.subarray(off,off+len)}
};
function fixture(dir,size=4096){
  const file=path.join(dir,'Manifest.db');fs.mkdirSync(path.join(dir,'af'));
  const chat=path.join(dir,'af',id);
  const index=new DatabaseSync(file);
  index.exec(`PRAGMA page_size=${size};CREATE TABLE Files(fileID TEXT PRIMARY KEY, domain TEXT, relativePath TEXT, flags INTEGER, file BLOB);`);
  const ins=index.prepare("INSERT INTO Files VALUES(?,?,?,1,zeroblob(3500))");
  index.exec('BEGIN');
  for(let i=0;i<60;i++)ins.run(String(i),'irrelevant','Other.db');
  ins.run(id,'AppDomainGroup-group.net.whatsapp.WhatsApp.shared','ChatStorage.sqlite');
  index.exec('COMMIT');index.close();
  const db=new DatabaseSync(chat);
  db.exec(`PRAGMA page_size=${size};
    CREATE TABLE "ZWACHATSESSION" ("Z_PK" INTEGER PRIMARY KEY, ZCONTACTJID VARCHAR, ZPARTNERNAME TEXT, OTHER NUMERIC(10, 2));
    CREATE TABLE ZWAMESSAGE(Z_PK INTEGER PRIMARY KEY, ZCHATSESSION INTEGER, ZISFROMME INTEGER, ZTEXT TEXT, ZMESSAGEDATE TIMESTAMP);
    INSERT INTO ZWACHATSESSION VALUES (1,'447700900110@s.whatsapp.net','Mum',NULL),(2,'447700900112@s.whatsapp.net','Ada Work',NULL),(3,'663@g.us','Club',NULL),(4,'787878787878@lid','Unknown',NULL);
    BEGIN`);
  const stmt=db.prepare("INSERT INTO ZWAMESSAGE (ZCHATSESSION,ZISFROMME,ZTEXT,ZMESSAGEDATE) VALUES(?,?,?,?)");
  for(let i=0;i<302;i++)stmt.run(i%4+1,i%3===0?1:0,'PRIVATE'.repeat(i===1?7000:6),Date.parse('2026-12-24T23:22:10Z')/1000-978307200-i*43200+0.35);
  db.exec('COMMIT');db.close();
  return {file,chat}
}
for(const size of [512,4096,16384,65536]){
  test('Browser reader agrees with native SQLite at page size '+size,t=>{
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v3-'));
    t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
    const {file,chat}=fixture(dir,size);
    assert.deepEqual(Reader.manifest(load(file)),{file:id,wal:''});
    const browser=Reader.scan(load(chat),now),native=extract(file,now);
    const byName=(a,b)=>a.name.localeCompare(b.name);
    assert.deepEqual(browser.entries.sort(byName).map(x=>x.activity),native.entries.sort(byName).map(x=>x.activity));
    assert.equal(browser.entries.find(x=>x.name==='Unknown').phone,'');
    assert.equal(browser.counts.groups,1);assert.equal(browser.counts.rows,302);
    assert.ok(!JSON.stringify(browser).includes('PRIVATE'))
  })
}
test('Encrypted and incomplete input is rejected',()=>{
  assert.throws(()=>Reader.manifest({size:300,read:()=>new Uint8Array(100)}),/Encrypted/);
  const header=Buffer.alloc(100);header.write('SQLite format 3\0');header.writeUInt16BE(4096,16);
  assert.throws(()=>Reader.scan({size:120,read:()=>header},now),/incomplete/)
});
test('Names, greetings and years',()=>{
  assert.equal(Season.message('Merry Christmas, {first}!',{name:'Uncle Tim'},'Christmas',now),'Merry Christmas, Uncle Tim!');
  assert.equal(Season.message('Hello, {first}!',{name:'+447700900123'},'Christmas',now),'Hello!');
  assert.equal(Season.message('Welcome {year}',{name:'Test'},'New Year',now),'Welcome 2027');
  assert.equal(Season.eventId('New Year',now),Season.eventId('New Year','2027-01-01'));
  assert.notEqual(Season.eventId('Christmas',now),Season.eventId('New Year',now))
});
test('English queries, negative filters, boundaries and unsupported wording',()=>{
  const p={group:'Close friends',name:'Example',b:'01-02',activity:{last:'2026-12-15',days:['2026-12-15'],count:24,sent:10,received:14}};
  const check=(q,x=p)=>Season.matches(x,Season.parse(q),now);
  assert.ok(check('family and friends I spoke to in the last 30 days'));
  assert.ok(check('everyone not yet greeted except vendors and work'));
  assert.ok(!check('everyone except work and vendors',{...p,group:'Work'}));
  assert.ok(check('birthdays in the next 14 days'));
  assert.ok(check('friends with more than 20 messages'));
  assert.ok(!check('friends I haven’t spoken to in 90 days'));
  assert.ok(!check('people I spoke to in the last 10 days'));
  assert.ok(!check('quiet for 90 days',{...p,activity:null}));
  assert.throws(()=>check('everyone except the team in London'),/exclude|Unrecognised/);
});
test('Local classification learns from labels without changing manual choices',()=>{
  const a={last:now,days:[now],sent:10,received:12,count:22};
  const people=Array.from({length:6},(_,i)=>({group:i<3?'Work':'Vendors',manual:true,activity:i<3?a:{...a,count:2000,last:'2024-05-19'}}));
  const rows=[{activity:a,group:'Unsorted'},{activity:a,group:'Friends',locked:true}];
  Season.learn(rows,people);assert.deepEqual(rows.map(r=>r.group),['Work','Friends'])
});
test('All offline assets exist and have no user data paths',()=>{
  const src=fs.readFileSync('docs/sw.js','utf8');
  for(const path of JSON.parse(src.split('const urls=')[1].split('.map(')[0].replaceAll("'",'"'))){
    assert.ok(fs.existsSync('docs/'+path));assert.doesNotMatch(path,/\.csv|\.db|\.sqlite|\.circles/)
  }
});
module.exports={fixture};


test('Folder picker follows a read-only hashed file and stops for incomplete, journalled or encrypted snapshots', async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v3folder-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const {file,chat}=fixture(dir);
  const missing=()=>{throw Object.assign(Error('missing'),{name:'NotFoundError'})};
  const handle=root=>({
    async getFileHandle(name){
      const f=path.join(root,name);
      return fs.existsSync(f)?{getFile:async()=>load(f)}:missing()
    },
    async getDirectoryHandle(name){
      const d=path.join(root,name);
      return fs.existsSync(d)?handle(d):missing()
    }
  });
  const ctx={window:{showDirectoryPicker:async opts=>{assert.equal(opts.mode,'read');return handle(dir)}},normal:p=>p};
  require('node:vm').runInNewContext(fs.readFileSync('docs/folder.js','utf8'),ctx);
  ctx.readSnapshot=async(f,task)=>task==='index'?Reader.manifest(f):Reader.scan(f,now);
  const run=()=>ctx.browserBackup('folder',{isConnected:true});
  assert.equal((await run()).counts.rows,302);
  fs.renameSync(chat,path.join(dir,id));assert.equal((await run()).entries.length,3);
  fs.unlinkSync(path.join(dir,id));await assert.rejects(run,/missing/);
  fs.writeFileSync(file+'-wal','pending');await assert.rejects(run,/journal/);
  fs.unlinkSync(file+'-wal');fs.writeFileSync(file,Buffer.alloc(512));await assert.rejects(run,/Encrypted/);
  fs.unlinkSync(file);await assert.rejects(run,/Manifest.db/)
});
test('Holiday shortcuts preserve review selections and separate remaining from non-work audiences',()=>{
  const ctx={Season,art:'',asNum:String,btn:()=>'',esc:x=>x};
  const vm=require('node:vm');
  vm.runInNewContext(fs.readFileSync('docs/workspace.js','utf8')+'\nthis.shortcuts=quickQueries',ctx);
  for(const [,query] of ctx.shortcuts)assert.doesNotThrow(()=>Season.parse(query));
  const shortcut=name=>Season.parse(ctx.shortcuts.find(r=>r[0]===name)[1]);
  assert.ok(shortcut('Still to greet').pending);
  assert.deepEqual(shortcut('Still to greet').exclude,[]);
  assert.deepEqual(shortcut('Personal only').exclude.sort(),['Vendors','Work']);
  const users=[{name:'John'},{name:'Mary'}];
  Object.assign(ctx,{chosen:new Set([1]),matches:()=>users,available:()=>users.slice(1),f:{},compose:(rows,ev)=>{assert.equal(ev,'Christmas');assert.deepEqual(rows,users.slice(1))}});
  ctx.audience()
});
