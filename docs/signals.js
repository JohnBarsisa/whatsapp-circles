'use strict';
// Temporary per-day markers collapse to monthly counts before anything leaves the reader.
const Signals=(()=>{
  function time(raw){
    const m=String(raw).match(/[T\s,](\d\d?):(\d\d)(?::(\d\d))?\s*([ap]\.?m\.?)?/i);
    if(!m||+m[1]>23||+m[2]>59||+(m[3]||0)>59)return null;
    let h=+m[1];
    if(m[4]){if(!h||h>12)return null;h=h%12+(/^p/i.test(m[4])?12:0)}
    return h*3600+(+m[2])*60+Number(m[3]||0)
  }
  function track(a,d,dir,stamp,now){
    if(d.slice(0,4)<Number(now.slice(0,4))-1)return;
    const map=a.markers??=new Map(),prev=map.get(d);
    if(!Number.isFinite(stamp)||!dir){map.set(d,{stamp:-Infinity});return}
    if(!prev||stamp<prev.stamp)map.set(d,{stamp,dir});
    else if(stamp===prev.stamp&&dir!==prev.dir)prev.dir=''
  }
  function final(a){
    if(!a.markers)return a;
    const months={};
    for(const [date,v] of a.markers){
      const m=months[date.slice(0,7)]??={days:0,mine:0,theirs:0};
      m.days++;
      if(v.dir==='out')m.mine++;
      if(v.dir==='in')m.theirs++
    }
    delete a.markers;a.months=months;return a
  }
  function metrics(a,now){
    if(!a)return {score:null,mine:0,theirs:0,peak:0,prior:0};
    const gap=Math.max(0,Math.round((Date.parse(now)-Date.parse(a.last))/86400000));
    const days=a.days.filter(d=>d<=now&&Date.parse(now)-Date.parse(d)<90*86400000).length;
    const total=(a.sent||0)+(a.received||0),balance=total?2*Math.min(a.sent,a.received)/total:0;
    const score=Math.round(40*Math.min(days/20,1)+25*Math.max(0,1-gap/90)+20*balance+15*Math.min(1,Math.log10(1+(a.count||0))/3));
    let mine=0,theirs=0,peak=0,prior=0;
    for(const [key,v] of Object.entries(a.months||{})){
      if(key>now.slice(0,7)||+key.slice(0,4)<+now.slice(0,4)-1)continue;
      mine+=v.mine;theirs+=v.theirs;
      if(key<now.slice(0,7)){
        prior=Math.max(prior,v.days);
        if(key.startsWith(now.slice(0,4)))peak=Math.max(peak,v.days)
      }
    }
    return {score,mine,theirs,peak,prior,days,gap,balance}
  }
  return {time,track,final,metrics}
})();
if(typeof module!=='undefined')module.exports=Signals;
