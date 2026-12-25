'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {normal,birthday,nextDate,parseCards,chat,stats,match,fill,wa,calendar,pack,unpack}=require('./docs/core.js');
const now='2026-12-25';
test('local format and explicit international numbers',()=>{
  assert.equal(normal('0801 234 5678'),'+2348012345678');
  assert.equal(normal('07700 900123','GB'),'+447700900123');
  assert.equal(normal('tel:0044 7700 900123'),'+447700900123');
  for(const bad of ['123','+23408012345678','08012345678,08012345679','+44 (0)7700900123','+000000000','+1-202-555-0100 x777'])assert.equal(normal(bad),'');
});
test('vCards with yearless birthday, folded lines, repeated numbers and missing fields',()=>{
  const s=parseCards('BEGIN:VCARD\nFN:Example\\, Test\nitem1.TEL;TYPE=CELL:+44 7700\n 900123\nTEL:07700900123\nBDAY:--0229\nEND:VCARD\nBEGIN:VCARD\nFN:No number\nEND:VCARD','GB');
  assert.equal(s.rows.length,1);assert.equal(s.rows[0].name,'Example, Test');assert.equal(s.rows[0].b,'02-29');assert.equal(s.skipped,1)
});
test('calendar boundaries',()=>{
  assert.equal(birthday('2020-02-30'),'');assert.equal(nextDate('02-29',now),'2028-02-29');assert.equal(nextDate('12-25',now),now);assert.equal(nextDate('01-01',now),'2027-01-01')
});
test('read only sender headers, aggregate active days, reject obvious groups',()=>{
  const sample='[24/12/26, 6:15:42 PM] A: private text\ncontinued\n24/12/2026, 19:00 - B: more text\n25/12/2026, 12:00 - B: hi\n';
  assert.deepEqual(chat(sample,'DMY',now),{count:3,days:['2026-12-24',now],last:now});
  assert.throws(()=>chat(sample+'25/12/2026, 18:00 - C: group','DMY',now));
  assert.equal(chat('[12/25/26, 12:00:02 AM] A: ok','MDY',now).last,now)
});
test('combine circles and birthday with activity while keeping absent data unknown',()=>{
  const f={q:'',groups:['Close family','Friends'],activity:'quiet',birth:'fortnight',status:'ready'};
  const p={name:'Sample',group:'Friends',b:'01-02',activity:null};
  assert.equal(match(p,f,now),false);
  p.activity={days:[],last:'2026-09-01'};assert.equal(match(p,f,now),true);
  p.mute=true;assert.equal(match(p,f,now),false);
  assert.equal(stats(p,now).until,8)
});
test('personalisation and click-to-chat encoding without contacting WhatsApp',()=>{
  const text=fill('Hi {first} & {name} 🎂',{name:'Z K',nick:'Zee'});
  assert.equal(text,'Hi Zee & Z K 🎂');const url=new URL(wa('+447700900123',text));assert.equal(url.href.split('?')[0],'https://wa.me/447700900123');assert.equal(url.searchParams.get('text'),text);
  assert.throws(()=>wa('Sample 1',text))
});
test('calendar protects line boundaries and sets annual 9 am WAT alert',()=>{
  const s=calendar([{id:'abc',title:'Test,\nATTENDEE:test',b:'12-25'}]);
  assert.match(s,/T080000Z/);assert.match(s,/RRULE:FREQ=YEARLY/);assert.match(s,/BEGIN:VALARM/);assert.doesNotMatch(s,/\nATTENDEE/)
});
test('encrypted backup round trip and wrong passphrase rejection',async()=>{
  const obj={people:[{name:'Sample Contact'}]},pass='fictional passphrase';
  const file=await pack(obj,pass);assert.ok(!(await file.text()).includes('Sample Contact'));
  assert.deepEqual(await unpack(file,pass),obj);await assert.rejects(unpack(file,'other password'))
});
