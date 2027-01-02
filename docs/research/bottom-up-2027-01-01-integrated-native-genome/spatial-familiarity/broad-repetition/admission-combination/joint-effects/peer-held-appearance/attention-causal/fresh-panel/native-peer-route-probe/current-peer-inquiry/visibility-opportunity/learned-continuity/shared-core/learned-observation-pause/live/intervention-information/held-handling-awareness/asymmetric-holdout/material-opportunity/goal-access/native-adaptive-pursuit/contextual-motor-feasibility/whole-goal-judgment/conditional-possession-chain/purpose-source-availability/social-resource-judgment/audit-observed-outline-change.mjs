// Only positive identity sightings construct candidate extent changes; an
// independent actual physical transfer stream validates changes afterwards.
// No hidden mass or terminal label enters the candidate construction.
import fs from 'node:fs';import zlib from 'node:zlib';import assert from 'node:assert/strict';
const [out,...files]=process.argv.slice(2),key=x=>JSON.stringify(x),cue=o=>o?.appearance&&key(['shape','color','texture'].map(k=>o.appearance[k])),radius=m=>Number.isFinite(m)&&m>0?Math.max(1,Math.min(12,Math.round(Math.cbrt(m)))):null,lives=[];
for(const path of files){
 const d=JSON.parse(zlib.gunzipSync(fs.readFileSync(path))),observations=[],counts={own:{continued:0,unchanged:0,decreased:0,increased:0},peer:{continued:0,unchanged:0,decreased:0,increased:0}};
 for(const actor of d.final.map(x=>x.id)){
  const frames=d.frames.filter(x=>x.actor===actor),pose=new Map(d.heldHandlingFrames.filter(x=>x.actor===actor).map(x=>[x.t,x]));
  for(const kind of ['own','peer']){
   const last=new Map();let previous=null,generation=0;
   for(const f of frames){
    const subject=kind==='own'?actor:f.peer?.id;
    if(!previous||f.t!==previous.t+15||f.scene!==previous.scene||f.epoch!==previous.epoch||!f.awake||!subject||kind==='peer'&&previous.peer?.id!==subject){last.clear();generation++;}
    previous=f;if(!f.awake||!subject)continue;
    const p=pose.get(f.t)?.[kind],r=p?.item?.outlineRadius,id=p?.item?.id;
    if(p?.visibility!=='handling'||!Number.isInteger(r)||!id||!cue(p.item))continue;
    const k=key([generation,subject,id]),now={t:f.t,at:f.at,actor,subject,epoch:f.epoch,scene:f.scene,id,appearance:cue(p.item),radius:r,position:p.item.position},old=last.get(k);
    if(old&&now.t-old.t<=900&&old.appearance===now.appearance){
     counts[kind].continued++;
     const effect=r<old.radius?'decreased':r>old.radius?'increased':'unchanged';counts[kind][effect]++;
     if(effect!=='unchanged')observations.push({kind,observer:actor,subject,id,before:old,after:now,effect,authority:false,provenance:kind==='peer'?'observed-local-physical-change':'direct-own-physical-change'});
    }
    last.set(k,now);if(last.size>128)last.delete(last.keys().next().value);
   }
  }
 }
 // Separate actual transfer stream is an independent audit, not observer knowledge.
 for(const x of observations){
  const rs=d.digestiveTransfers.filter(q=>q.event.actorId===x.subject&&q.event.target===x.id&&q.t>x.before.t&&q.t<=x.after.t);
  x.audit={transfers:rs.map(q=>({t:q.t,before:q.event.before?.massGrams,after:q.event.after?.massGrams,portion:q.event.portion?.massGrams,removed:q.event.removed,result:q.event.ingestion?.ok})),
   verified:rs.length>0&&rs.every(q=>q.event.ingestion?.ok===true&&q.event.removed!==true)&&radius(rs[0].event.before?.massGrams)===x.before.radius&&radius(rs.at(-1).event.after?.massGrams)===x.after.radius&&rs.every(q=>q.event.before.massGrams>q.event.after.massGrams)};
  if(x.audit.verified)assert(x.effect==='decreased');
 }
 const result={seed:d.site.ecologySeed,seconds:d.seconds,counts,changes:observations,verifiedOwn:observations.filter(x=>x.kind==='own'&&x.audit.verified).length,verifiedPeer:observations.filter(x=>x.kind==='peer'&&x.audit.verified).length};lives.push(result);console.log(JSON.stringify({seed:result.seed,seconds:result.seconds,counts,verifiedOwn:result.verifiedOwn,verifiedPeer:result.verifiedPeer}));
}
fs.writeFileSync(out,zlib.gzipSync(JSON.stringify({lives}),{level:9}));
