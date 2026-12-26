'use strict';
const Season=(()=>{
  const core=typeof module==='undefined'?{today,dateGap,stats}:require('./core.js');
  const signals=typeof module==='undefined'?Signals:require('./signals.js');
  const categories=[
    [/\b(close|immediate)\s+family\b/g,['Close family']],
    [/\b(close|best)\s+friends?\b/g,['Close friends']],
    [/\b(extended family|relatives?)\b/g,['Family']],
    [/\b(family|families)\b/g,['Close family','Family']],
    [/\bfriends?\b/g,['Close friends','Friends']],
    [/\b(work|clients?|office|colleagues?|co-workers?|coworkers?)\b/g,['Work']],
    [/\b(vendors?|sellers?|shops?)\b/g,['Vendors']],
    [/\bacquaintances?\b/g,['Acquaintances']],
    [/\b(unsorted|uncategorised|uncategorized)\b/g,['Unsorted']]
  ];
  function parse(input){
    const q={include:[],exclude:[],tags:[]};
    let s=input.trim().toLowerCase().replace(/[’']/g,'').replace(/\s+/g,' ');
    if(!s)throw Error('Type a query or use a shortcut below.');
    const take=(re,fn)=>{s=s.replace(re,(...args)=>{fn(...args);return ' '})};
    // Accept common spoken forms. Any words left over still produce an error.
    s=s.replace(/\b(?:business contacts?|businesses|professional contacts?|work contacts?|work colleagues?)\b/g,'work')
       .replace(/\b(?:service providers?|suppliers?)\b/g,'vendors')
       .replace(/\b(?:loved ones|inner circle)\b/g,'close family and close friends')
       .replace(/\b(?:best mates?|mates|pals|buddies)\b/g,'friends')
       .replace(/\b(?:anyone|people|contacts?) i(?:ve)? (?:already )?(?:wished|greeted|sent (?:a )?greetings? to)\b/g,'already greeted')
       .replace(/\b(?:i |we )?(?:havent|have not|didnt|did not) (?:yet )?(?:wished|greeted|sent greetings? to)(?: yet)?\b/g,'not yet greeted')
       .replace(/\b(?:and |but )?(?:exclude|excluding|skip|except|leave out)\s+(?:those |people |contacts |anyone )?(?:who )?(?:ive |i )?already (?:greeted|wished|messaged|sent greetings? to)\b/g,' not yet greeted')
       .replace(/\b(?:have not|did not|didnt|dont)\b/g,'havent')
       .replace(/\b(?:spoken|talked|chatted|messaged|texted|heard from|been in touch)\s+(?:with |to )?(?:for |in )?(?:the )?(?:last |past )?/g,m=>m.replace(/texted|heard from|been in touch/,'spoken'))
       .replace(/\b(?:i |we )?used to (?:talk|chat|speak)(?: to)?(?: a lot| often)?\b/g,'previously active')
       .replace(/\b(?:texted|text|talk|speak|chat|communicate|message) (?:to |with )?(?:the )?(?:most|a lot)\b/g,'most active')
       .replace(/\b(?:talk|chat|speak|text) (?:with |to )?(?:very )?often\b/g,'often')
       .replace(/\b(?:lost touch with|fallen out of touch with|gone quiet|not been in touch with|havent been in touch with)\b/g,'quiet')
       .replace(/\b(?:excluding|except|without|but not|minus) (?:anyone |people )?(?:i )?(?:already greeted|already wished)\b/g,'not yet greeted')
       .replace(/\b(?:(?:and )?exclude|excluding|except|skip|leave out)\s+(?:anyone |people )?(?:who )?already greeted\b/g,'not yet greeted')
       .replace(/\b(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve) (days?|weeks?|months?|years?)\b/g,(m,u)=>({a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12})[m.split(' ')[0]]+' '+u)
       .replace(/\b(?:merry|happy|but(?! not)|very|please|usually|normally|mostly|more often|really|just|also|whom|we|our|between us|can you|could you|give me|bring up|all of|those|they|them)\b/g,' ')
       .replace(/[,;:]/g,' ').replace(/\s+/g,' ').trim();
    take(/\b(?:top|first) (\d+)\b/,(_,n)=>{
      if(+n<1||+n>5000)throw Error('Choose between 1 and 5,000 people.');
      q.limit=+n;q.rank=true
    });
    take(/\b(?:i was |we were |were |used to be )?(?:close(?: to)?|active|in touch|talked a lot|chatted a lot) earlier this year\b/,()=>q.earlier='year');
    take(/\b(?:used to (?:talk|chat|speak)(?: to)?(?: a lot| often)?|used to be close(?: to)?|previously close|previously active)\b/,()=>q.earlier='prior');
    take(/\b(?:closest|most active|strongest (?:connections|relationships)|most contacted|in order of closeness|by closeness)\b/,()=>q.rank=true);
    take(/\b(?:closeness|activity|connection)?\s*score (?:of )?(?:at least |above |over |>= ?)?(\d+)\+?/, (m,n)=>{
      q.score=+n+(/\b(?:above|over)\b/.test(m)?1:0);if(q.score>100)throw Error('Scores range from 0 to 100.')
    });
    take(/\b(?:i (?:start|initiate|reach out|message|text|contact)(?: the)?(?: conversations?| chats?)?(?: first| more)?|i go first)\b(?! (?:to|in|for|with|the last))/,()=>q.starter='mine');
    take(/\b(?:(?:who |that )?(?:start|initiate|reach out|message|text|contact)(?: me| the)?(?: conversations?| chats?)? (?:first|more)|start conversations|initiate chats)\b/,()=>q.starter='theirs');
    take(/\b(?:one way)\b/,()=>q.one=true);
    take(/\b(?:need(?:s)? review|uncertain|to review)\b/,()=>q.review=true);
    s=s.replace(/\b(?:and |or )?already greeted\b/g,(word,index,raw)=>/\b(except|exclude|excluding|leave out|skip|without|minus)\b/.test(raw.slice(0,index))?'not yet greeted':word);
    take(/\b(?:already greeted|already wished|marked done)\b/,()=>q.completed=true);
    take(/\b(?:from nigeria|in nigeria|nigerian(?: numbers?)?)\b/,()=>q.code='+234');
    take(/\b(?:from (?:the )?uk|in (?:the )?uk|uk numbers?)\b/,()=>q.code='+44');
    take(/\b(?:country code|starting with) \+?(\d{1,4})\b/,(_,n)=>q.code='+'+n);
    if(q.earlier)q.tags.push('8+ active days in a past month'+(q.earlier==='year'?' this year':''));
    if(q.rank)q.tags.push((q.limit?'Top '+q.limit+' · ':'')+'By closeness score');
    if(q.starter)q.tags.push((q.starter==='mine'?'I start':'They start')+' more days · 3+ known');
    if(q.score!==undefined)q.tags.push('Score ≥ '+q.score);
    if(q.review)q.tags.push('Check suggestions');
    if(q.completed)q.tags.push('Done or scheduled');
    if(q.code)q.tags.push(q.code);

    take(/\b(?:not yet greeted|not greeted|not yet sent|not messaged yet|havent greeted|ungreeted|still to greet|not done|remaining)\b/,()=>q.pending=true);
    take(/\b(?:christmas|xmas|new year|birthday greetings)\b/,m=>{q.event=m==='new year'?'New Year':m==='birthday greetings'?'Birthday':'Christmas'});
    take(/\b(?:birthdays?|born)\s*(?:in (?:the )?)?(today|tomorrow|this month|this week|next (?:\d+ )?(?:days?|weeks?))?\b/,(_,v)=>{q.birth=v||'known'});
    take(/\b(?:no (?:chat )?(?:history|data)|without (?:chat )?(?:history|data))\b/,()=>q.unknown=true);
    take(/\b(?:one[- ]sided|unbalanced)\b/,()=>q.one=true);
    take(/\b(?:two[- ]way|mutual|both ways)\b/,()=>q.mutual=true);
    take(/\b(?:frequent(?:ly)?|regular(?:ly)?|often|active often)\b/,m=>q.days=m.startsWith('frequent')?20:8);
    take(/\b(?:haven[t]? (?:talked|spoken|chatted|messaged)|not (?:messaged|active|contacted|spoken)|quiet|dormant|inactive|reconnect)\b/,()=>q.quiet=true);
    take(/\b(?:at least\s+|over\s+|more than\s+)?(\d+)\+?\s+(messages?|active days?)\b/, (m,n,t)=>{q[t.startsWith('active')?'days':'count']=+n+(/^(over|more)/.test(m)?1:0)});
    take(/\b(?:(?:the )?(?:last|past|previous|within)\s+)?(\d+|a|one|two|three|six)\+?\s+(days?|weeks?|months?|years?)\b/,(_,n,u)=>{
      q.span=(Number(n)||({a:1,one:1,two:2,three:3,six:6})[n])*({d:1,w:7,m:30,y:365})[u[0]]
    });
    take(/\b(?:recent|recently|this week|this month|today)\b/,m=>q.span=m==='this week'?7:m==='today'?1:30);
    take(/\b(?:active|chat history|with chats|talked|spoke|spoken|messaged|chatted|contacted)\b/g,()=>q.known=true);
    if(q.quiet&&!q.span)q.span=90;
    if(q.span===0||q.span>36500)throw Error('Use a positive date range up to 100 years.');
    if(q.unknown&&(q.known||q.days||q.quiet||q.span||q.count||q.one||q.mutual))throw Error('Choose either no chat data or an activity filter.');
    s=s.replace(/\b(?:leave out|apart from)\b/g,'except');
    const parts=s.split(/\b(?:except|excluding|exclude|but not|without|minus|skip)\b/);
    let any=false;
    parts.forEach((part,i)=>{
      const arr=i?q.exclude:q.include;
      for(const [pattern,names] of categories)part=part.replace(pattern,()=>{arr.push(...names);return ' '});
      if(i&&!arr.length)throw Error('Name a circle to exclude, such as work or vendors.');
      if(/\b(all|everyone|everybody|anyone|contacts|people)\b/.test(part))any=true;
      part=part.replace(/\b(all|everyone|everybody|anyone|contacts?|people|and|or|my|show|select|which|whose|about|their|ago|during|ive|yet|me|who|with|from|i|ive|to|the|for|in|of|that|have|had|a|has|list|find|please|greet|greeting|greetings|send|only|since|on|is|are|in touch|chats?|at least|more than)\b/g,' ').replace(/[,?.!+&]/g,'').trim();
      if(part)throw Error('Unrecognised words “'+part+'”. Try a shortcut or use the name search below.')
    });
    q.include=[...new Set(q.include)];q.exclude=[...new Set(q.exclude)];
    if(q.include.length)q.tags.push(q.include.join(' or '));
    if(q.exclude.length)q.tags.push('Except '+q.exclude.join(', '));
    if(q.span)q.tags.push(q.quiet?'Quiet for '+q.span+'+ days':'Last '+q.span+' days');
    if(q.days)q.tags.push(q.days+'+ active days in 90');
    if(q.count)q.tags.push(q.count+'+ records');
    if(q.birth)q.tags.push('Birthdays · '+q.birth);
    if(q.one)q.tags.push('One-sided');
    if(q.mutual)q.tags.push('Two-way');
    if(q.unknown)q.tags.push('No chat data');
    if(q.known&&!q.span&&!q.days)q.tags.push('With chat data');
    if(q.pending&&q.completed)throw Error('Choose greeted or still to greet.');
    if(q.pending)q.tags.push('Still to greet');
    if(!q.tags.length&&!any)throw Error('Choose a group or filter, or type everyone.');
    return q
  }
  function matches(p,q,now=core.today()){
    if(!q)return true;
    if(q.include.length&&!q.include.includes(p.group)||q.exclude.includes(p.group))return false;
    const a=p.activity,s=core.stats(p,now);
    if(q.code&&!p.phone?.startsWith(q.code)||q.review&&!(p.auto||p.multi||p.group==='Unsorted'))return false;
    if(q.starter||q.earlier||q.rank||q.score!==undefined){
      if(!a)return false;
      const m=signals.metrics(a,now);
      if(q.score!==undefined&&m.score<q.score)return false;
      if(q.earlier&&(q.earlier==='year'?m.peak:m.prior)<8)return false;
      if(q.starter&&(m.mine+m.theirs<3||m[q.starter]<=(m.mine+m.theirs)/2))return false
    }
    if(q.known&&!a||q.unknown&&a)return false;
    if(q.span&&(!a||(q.quiet?s.age<q.span:s.age>=q.span)))return false;
    if(q.days&&s.days<q.days||q.count&&(!a||a.count<q.count))return false;
    if(q.one&&(!a||!(a.sent+a.received>=20&&Math.min(a.sent,a.received)<(a.sent+a.received)*0.1)))return false;
    if(q.mutual&&!(a?.sent&&a.received))return false;
    if(q.birth){
      if(!p.b)return false;
      const b=q.birth;
      if(b==='this month')return p.b.slice(0,2)===now.slice(5,7);
      if(b==='tomorrow')return s.until===1;
      if(b==='today')return s.until===0;
      if(b!=='known'&&s.until>=(Number(b.match(/\d+/)?.[0])||1)*(b.includes('week')?7:1))return false
    }
    return true
  }
  function eventId(event,now=core.today()){
    const year=Number(now.slice(0,4))+(event==='New Year'&&now.slice(5,7)==='12'?1:0);
    return event+'-'+year
  }
  const greetings={
    'Christmas':{
      'Close family':'Merry Christmas, {first}! ❤️ Thank you for the love and support you’ve shown me this year. I thank God for you, and I pray He keeps us all in good health and peace. Love you!',
      Family:'Merry Christmas, {first}! 🎄 May God bless you and everyone at home with good health, peace and plenty of reasons to smile. Please give my love to the family.',
      'Close friends':'Merry Christmas, {first}! 🎄 I’m really glad to have you in my corner. I hope you get plenty of rest, good food and a proper laugh today. God bless you!',
      Friends:'Merry Christmas, {first}! 🎄 Hope you’re having a lovely day with the people you love. Wishing you joy, good health and plenty of good news in the year ahead.',
      Work:'Merry Christmas, {first}. Wishing you and your family a peaceful festive season, a well-deserved break and a happy, healthy year ahead.',
      Vendors:'Merry Christmas, {first}! Thank you for your help this year. Wishing you and your family a joyful Christmas and a prosperous New Year.',
      other:'Merry Christmas, {first}! Wishing you and your loved ones peace, good health and plenty of joy this festive season. 🎄'
    },
    'New Year':{
      'Close family':'Happy New Year, {first}! ❤️ I’m grateful to God for another year with you. May He keep us close, healthy and full of joy in {year}.',
      Family:'Happy New Year, {first}! May God bless you and everyone at home with peace and good health throughout {year}.',
      'Close friends':'Happy New Year, {first}! Here’s to more laughter, bigger wins and more time together in {year}. I’m grateful for you!',
      Friends:'Happy New Year, {first}! I hope {year} brings good news, new opportunities and many reasons to celebrate.',
      Work:'Happy New Year, {first}. Wishing you and your family good health, happiness and every success in {year}.',
      Vendors:'Happy New Year, {first}! Thank you for your support. Wishing you a prosperous {year}.',
      other:'Happy New Year, {first}! Wishing you and your loved ones a peaceful and fulfilling {year}.'
    }
  };
  function message(t,p,event,now=core.today()){
    const name=p.name.trim(),first=p.nick||name.split(/\s+/)[0],year=eventId(event,now).split('-').pop();
    const usable=x=>/[a-zA-Z\p{L}]/u.test(x)&&!x.includes('@')&&!/^[+0-9]/.test(x);
    const title=/^(mr|mrs|ms|dr|prof|auntie|aunty|uncle|bro|pastor|chief|sir|engr|rev|bestie|big|sis|sister|brother|mama|papa)\.?$/i.test(first);
    const short=title&&!p.nick?name.split(/\s+/).slice(0,2).join(' '):first;
    return t.replace(/\{(first|name|year)\}/g,(_,k)=>k==='year'?year:k==='first'?(usable(short)?short:''):(usable(name)?name:'')).replace(/,\s*([!.?])/g,'$1').trim()
  }
  // Nearest-neighbour model trained solely on manual corrections within this profile.
  function learn(rows,people){
    const now=core.today();
    const vector=a=>[Math.min(a.days.length/25,1),Math.min(core.dateGap(now,a.last)/90,1),a.sent/(a.sent+a.received),Math.min(1,Math.log10(1+a.count)/4)];
    const good=a=>a&&a.sent+a.received>=5;
    const labelled=people.filter(p=>p.manual&&['Work','Vendors','Friends','Acquaintances'].includes(p.group)&&good(p.activity)).map(p=>({...p,v:vector(p.activity)}));
    if(labelled.length<6||new Set(labelled.map(p=>p.group)).size<2)return;
    for(const r of rows){
      if(r.locked||!good(r.activity)||!['Friends','Acquaintances','Unsorted'].includes(r.group))continue;
      const v=vector(r.activity);
      const nearest=labelled.map(p=>[p.group,Math.hypot(...v.map((n,i)=>n-p.v[i]))]).sort((a,b)=>a[1]-b[1]).slice(0,3);
      if(nearest[2][1]<0.4&&nearest.every(n=>n[0]===nearest[0][0])){
        r.group=nearest[0][0];r.reason='Local model · similar activity to three people you labelled.'
      }
    }
  }
  return {parse,matches,eventId,greetings,message,learn}
})();
if(typeof module!=='undefined')module.exports=Season;
