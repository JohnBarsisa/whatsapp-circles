'use strict';
// Shared importer. Never keep message bodies. Day buckets use the last 90 calendar days.
const Bulk=(()=>{
  const signals=typeof module==='undefined'?Signals:require('./signals.js');
  const core=typeof module==='undefined'?{normal,today,dateGap,iso}:require('./core.js');
  const clean=s=>String(s||'').replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g,'').trim().slice(0,150);
  const key=s=>clean(s).normalize('NFKC').toLowerCase().replace(/[\s()_.\-]+/g,'');
  function phone(s,region='NG'){
    const v=clean(s).replace(/@(?:s\.whatsapp\.net|c\.us)$/i,'');
    if(v.includes('@'))return '';
    const flat=v.replace(/[\s().-]/g,'');
    return core.normal(v,region)||(/^[1-9]\d{9,14}$/.test(flat)?core.normal('+'+flat,'INT'):'')
  }
  function date(s,order){
    const m=clean(s).match(/^(\d{1,4})[.\/-](\d{1,2})[.\/-](\d{1,4})(?=$|[ T,])/);
    if(!m)return '';
    let [a,b,y]=m.slice(1).map(Number);
    if(m[1].length===4)[a,y]=[y,a];else if(order==='MDY')[a,b]=[b,a];
    if(y<100)y+=2000;
    if(y<2009||y>2200||a<1||a>31||b<1||b>12)return '';
    const d=y+'-'+String(b).padStart(2,'0')+'-'+String(a).padStart(2,'0');
    return core.iso(d)===d?d:''
  }
  function tally(){return {count:0,sent:0,received:0,first:'',last:'',days:new Set()}}
  function add(t,d,direction,now,n=1){
    t.count+=n;
    if(direction==='in')t.received+=n;
    if(direction==='out')t.sent+=n;
    if(d>t.last)t.last=d;
    if(!t.first||d<t.first)t.first=d;
    if(core.dateGap(now,d)<90)t.days.add(d)
  }
  function finish(t){return signals.final({...t,days:[...t.days].sort()})}
  function pattern(t,now=core.today()){
    if(!t)return 'Unknown';
    if(core.dateGap(now,t.last)>=90)return 'Dormant';
    const total=t.sent+t.received;
    if(total>=20&&Math.min(t.sent,t.received)/total<0.1)return 'One-sided';
    const n=t.days.filter(d=>core.dateGap(now,d)<90&&d<=now).length;
    return n>=20?'Frequent':n>=8?'Regular':'Occasional'
  }
  function suggest(name,t,now=core.today()){
    const n=clean(name).toLowerCase();
    const p=pattern(t,now);
    let group='Unsorted',reason='Too little evidence to suggest a relationship.';
    if(/\b(vendor|mechanic|plumber|electrician|tailor|logistics|pharmacy|salon|laundry|dispatch|catering|repairs?|barber|supplies|delivery|store|shop)\b/.test(n)){
      group='Vendors';reason='Service or shop label in the saved name.'
    }else if(/^(?:my\s+)?(mum|mom|mummy|mommy|dad|daddy|papa|mama|wife|husband|daughter|son|brother|sister|hubby|wifey)\b/.test(n)){
      group='Close family';reason='Immediate family term at the start of the name.'
    }else if(/\b(aunt|auntie|aunty|uncle|cousin|niece|nephew|grandma|grandpa|granny|grandad|granddad)\b/.test(n)){
      group='Family';reason='Family term in the name, possibly an honorific.'
    }else if(/\b(work|office|colleague|coworker|co-worker|coworkers|colleagues|employer|payroll|procurement|manager|hr|ecowas|client|accounts|supervisor|director)\b/.test(n)){
      group='Work';reason='Work label in the saved name.'
    }else if(/\b(bestie|best friend|bff|best pal|bestfriend)\b/.test(n)){
      group='Close friends';reason='Friendship label in the name.'
    }else if((p==='Regular'||p==='Frequent')&&t.sent>=5&&t.received>=5){
      if(t.days.length>=25&&Math.min(t.sent,t.received)>=35&&Math.min(t.sent,t.received)/(t.sent+t.received)>=0.28){
        group='Close friends';reason='25+ active days and sustained two-way activity. Check for work contacts.'
      }else{group='Friends';reason='Regular two-way conversation. Could also be work.'}
    }else if(p==='Occasional'&&t.count>=3&&t.sent&&t.received){
      group='Acquaintances';reason='Occasional two-way contact. Limited evidence.'
    }
    return {group,reason,pattern:p}
  }
  // Streaming CSV reader. Doubled quotes and quoted newlines may straddle chunks.
  function parser(delimiter,row){
    let quoted=false,after=false,cell='',cells=[],cr=false;
    function endCell(){cells.push(cell);cell='';if(cells.length>300)throw Error('Too many columns. Check the CSV format.')}
    function endRow(){endCell();if(cells.some(x=>x.trim()))row(cells);cells=[]}
    return {feed(chunk){
      for(let i=0;i<chunk.length;i++){
        const c=chunk[i];
        if(cr){cr=false;if(c==='\n')continue}
        if(after){
          after=false;
          if(c==='"'){cell+='"';continue}
          quoted=false
        }
        if(quoted){if(c==='"')after=true;else if(cell.length<350)cell+=c}
        else if(c==='"'&&!cell)quoted=true;
        else if(c===delimiter)endCell();
        else if(c==='\r'||c==='\n'){endRow();cr=c==='\r'}
        else if(cell.length<350)cell+=c
      }
    },end(){
      if(quoted&&!after)throw Error('Incomplete CSV. Export again with the header row enabled.');
      if(cells.length||cell)endRow()
    }}
  }
  function columns(headers){
    const h=headers.map(key),find=(...list)=>h.findIndex(k=>list.includes(k));
    const c={
      session:find('chatsession','chat','chatname','conversation','conversationname','thread','contactname','contact'),
      peer:find('chatid','chatjid','chatphone','contactid','contactphone','phonenumber','phone','remotejid','peer','peerid','partnerid'),
      sent:find('type','direction','messagedirection','fromme','isfromme','outgoing'),
      date:find('messagedate','date','datetime','timestamp','sentdate','date/time','dateandtime'),
      author:find('senderid','senderphone','sendernumber','from','sender'),
      authorName:find('sendername','authorname'),
      group:find('isgroup','grouptitle','groupname','chattype','conversationtype'),
      uid:find('messageid','messageuuid','stanzaid','guid')
    };
    if(h.includes('service')&&!h.includes('forwarded'))throw Error('This looks like an SMS or iMessage export. Use WhatsApp → Export to CSV.');
    if(c.date<0||(c.session<0&&c.peer<0))throw Error('No supported headers. Export WhatsApp CSV in English with Chat Session and Message Date, or use Chat, Phone, Date, Direction.');
    return c
  }
  function collector(order='DMY',region='NG',now=core.today()){
    const chats=new Map(),seen=new Set(),counts={rows:0,invalid:0,duplicates:0,groups:0,unresolved:0,system:0};
    function reader(header){
      const c=columns(header);
      return row=>{
        counts.rows++;
        const label=clean(row[c.session]),rawPeer=clean(row[c.peer]),peer=phone(rawPeer||label,region);
        if(!label&&!peer){counts.invalid++;return}
        const id=peer||rawPeer||label;
        if(!chats.has(id))chats.set(id,{name:label||peer||rawPeer,phone:peer,ids:new Set(),authors:new Set(),t:tally(),group:false,display:''});
        const x=chats.get(id);
        const kind=key(row[c.group]),dir=key(row[c.sent]);
        if(/@(g\.us|broadcast|newsletter)\b/i.test(label+' '+rawPeer)||kind&&!['no','false','0','direct','private','individual','contact','onetoone','1:1','single'].includes(kind)||dir==='group'){
          x.group=true;return
        }
        if(x.group)return;
        if(/^(system|notification|event|notice|groupaction)/.test(dir)){counts.system++;return}
        const rawSender=clean(row[c.author]),sender=phone(rawSender,region),author=clean(row[c.authorName]);
        const way=/^(incoming|received|in|inbound|receive|no|false|0)$/.test(dir)?'in':/^(outgoing|sent|out|outbound|send|yes|true|1)$/.test(dir)?'out':'';
        if(way!=='out'&&sender)x.ids.add(sender);
        if(way!=='out'&&rawSender&&!sender)x.authors.add(key(rawSender));
        if(way!=='out'&&author){if(!rawSender)x.authors.add(key(author));x.display=author}
        if(x.ids.size+x.authors.size>1){x.group=true;return}
        const d=date(row[c.date],order);
        if(!d||d>now){counts.invalid++;return}
        let uid=clean(row[c.uid]);
        if(uid&&!['-','0','null','n/a'].includes(uid.toLowerCase())){uid=JSON.stringify([id,uid]);if(seen.has(uid)){counts.duplicates++;return}seen.add(uid)}
        add(x.t,d,way,now);signals.track(x.t,d,way,signals.time(row[c.date]),now)
      }
    }
    function result(){
      const entries=[];
      for(const x of chats.values()){
        if(x.group){counts.groups++;continue}
        if(!x.t.count)continue;
        if(x.phone&&x.ids.size&&!x.ids.has(x.phone)){counts.unresolved++;continue}
        const p=x.phone||[...x.ids][0]||'';
        const label=phone(x.name,region)&&x.display?x.display:x.name;
        entries.push({name:label,phone:p,activity:finish(x.t),uncertain:!x.phone,source:'csv'})
      }
      return {entries,counts}
    }
    return {reader,result}
  }
  async function readCSV(files,opts={},progress=()=>{}){
    if(!files.length)throw Error('Choose at least one CSV file.');
    const batch=collector(opts.order,opts.region,opts.now);
    let size=0,done=0;
    const signatures=new Set();
    for(const file of files){
      const sig=[file.name,file.size,file.lastModified].join('/');
      if(signatures.has(sig))throw Error('Duplicate file selection. Choose each export once.');
      signatures.add(sig);size+=file.size
    }
    for(const file of files){
      const prefix=new Uint8Array(await file.slice(0,3).arrayBuffer());
      const enc=prefix[0]===255&&prefix[1]===254?'utf-16le':prefix[0]===254&&prefix[1]===255?'utf-16be':'utf-8';
      const decoder=new TextDecoder(enc);
      const head=new TextDecoder(enc).decode(await file.slice(0,8192).arrayBuffer()).split(/[\r\n]/)[0];
      const sep=[',','\t',';'].sort((a,b)=>head.split(b).length-head.split(a).length)[0];
      let consume;
      const r=parser(sep,fields=>{if(!consume)consume=batch.reader(fields);else consume(fields)});
      for(let offset=0;offset<file.size;offset+=1024*1024){
        const bytes=await file.slice(offset,offset+1024*1024).arrayBuffer();
        r.feed(decoder.decode(bytes,{stream:true}));done+=bytes.byteLength;
        progress(Math.round(done*100/size))
      }
      r.feed(decoder.decode());r.end();
      if(!consume)throw Error('An export was empty. Choose a CSV with a header row.')
    }
    return batch.result()
  }
  function prepare(batch,people,now=core.today()){
    const index=new Map(people.map(p=>[p.phone,p])),names=new Map(),seen=new Map();
    for(const p of people){const k=key(p.name);names.set(k,names.has(k)?null:p)}
    const rows=batch.entries.map(e=>{
      let num=e.phone||names.get(key(e.name))?.phone||'';
      const prior=index.get(num);
      const name=prior?.name||e.name||num;
      const proposed=suggest(name,e.activity,now);
      const locked=prior&&(prior.manual||(!prior.auto&&prior.group!=='Unsorted'));
      const verify=!num||e.uncertain&&(!prior||key(prior.name)!==key(e.name))||prior&&prior.activity?.last>e.activity.last;
      const row={...e,phone:num,customNumber:!num,name,prior,verify,selected:!!num&&!verify,locked:!!locked,...proposed,group:locked?prior.group:proposed.group};
      if(seen.has(num)&&num){row.verify=true;row.selected=false;seen.get(num).verify=true;seen.get(num).selected=false}
      seen.set(num,row);return row
    });
    return rows.sort((a,b)=>Number(b.verify)-Number(a.verify)||b.activity.last.localeCompare(a.activity.last)||a.name.localeCompare(b.name))
  }
  function merge(people,rows,uuid=()=>crypto.randomUUID()){
    const map=new Map(people.map(p=>[p.phone,p])),seen=new Set();
    for(const r of rows){
      if(!r.selected)continue;
      if(!r.phone||phone(r.phone)!==r.phone)throw Error('Review the selected phone numbers.');
      if(seen.has(r.phone))throw Error('Two selected chats use '+r.phone+'. Choose one or correct the number.');
      seen.add(r.phone);
      const old=map.get(r.phone);
      const p=old?{...old}:{id:uuid(),phone:r.phone,name:r.name||r.phone,nick:'',b:'',mute:false,group:'Unsorted'};
      p.activity=r.activity;if(!r.locked&&!r.edited)p.reason=r.reason;
      if(!old||r.edited||(!old.manual&&(old.auto||old.group==='Unsorted'))){
        p.group=r.group;p.auto=!r.edited;p.manual=!!r.edited
      }
      map.set(p.phone,p)
    }
    if(!seen.size)throw Error('Choose at least one verified one-to-one chat.');
    return [...map.values()]
  }
  return {phone,pattern,suggest,parser,collector,readCSV,prepare,merge,tally,add,finish}
})();
if(typeof module!=='undefined')module.exports=Bulk;
