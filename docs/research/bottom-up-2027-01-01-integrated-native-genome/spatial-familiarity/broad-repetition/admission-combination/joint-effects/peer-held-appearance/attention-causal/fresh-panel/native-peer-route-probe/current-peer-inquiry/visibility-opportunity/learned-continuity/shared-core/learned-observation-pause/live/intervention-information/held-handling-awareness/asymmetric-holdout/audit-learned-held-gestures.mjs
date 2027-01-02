// Analysis only: individual gesture templates from own completed paid
// handling, queried on contiguous visible peer handling sequences. No
// peer action labels enter learning or prediction. Only audit after
// prediction uses the actual paid host receipt for evaluation.
import fs from 'node:fs';import a from 'node:assert/strict';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),key=x=>JSON.stringify(x);
let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},inc=(o,k)=>o[k]=(o[k]??0)+1;
const N=8,MIN=4,MAX=64;
function features(xs){
 if(xs.length<MIN)return null;
 const samples=xs.map(x=>{const g=x.geometry;if(!point(g.body)||!point(x.item.position))return null;return [x.item.position.x-g.body.x,x.item.position.y-g.body.y];});
 if(samples.some(x=>!x))return null;
 return Array.from({length:N},(_,i)=>{const u=i*(samples.length-1)/(N-1),j=Math.floor(u),k=Math.min(samples.length-1,j+1),t=u-j;return samples[j].map((v,l)=>v*(1-t)+samples[k][l]*t);}).flat();
}
const metric=(a,b)=>Math.sqrt(a.reduce((s,x,i)=>s+(x-b[i])**2,0)/a.length);
function predict(earlier,x){
 // Require at least two distinct own target identities per candidate
 // motor, and a separated runner-up. No label-specific threshold.
 const grouped=new Map();for(const r of earlier){if(!grouped.has(r.motor))grouped.set(r.motor,new Map());grouped.get(r.motor).set(r.target,r);}
 const options=[...grouped].filter(([,v])=>v.size>=2).map(([motor,rs])=>{const ranked=[...rs.values()].map(r=>({r,d:metric(x,r.x)})).sort((a,b)=>a.d-b.d);return {motor,d:(ranked[0].d+ranked[1].d)/2,events:ranked.slice(0,2).map(y=>y.r.event)};}).sort((a,b)=>a.d-b.d);
 if(options.length<2)return {reason:'insufficient-own-distinct-contrast',options};
 // Distance may be used only if no ambiguous competing representation;
 // do not assume unseen peer movement matches any learned action.
 const q=options[0],r=options[1];if(!(q.d<r.d&&q.d<=2.5&&r.d-q.d>=1))return {reason:'ambiguous-or-unknown',options};
 return {reason:'tentative-own-pattern-match',motor:q.motor,options};
}
function intervals(d){
 const rows=new Map();for(const x of d.rows){const k=key(x.row.token);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(x);}
 return [...rows.values()].flatMap(x=>{const req=x.find(z=>z.row.kind==='request'),disp=x.find(z=>z.row.kind==='dispatch-return'),end=x.find(z=>z.row.kind==='completion');if(!req||!disp?.row.admitted||disp.row.threw||!end||!end.row.result.durationSeconds||end.row.result.durationSeconds<=0)return [];return [{actor:req.actorId,epoch:req.row.token.epoch,scene:req.row.start.scene,start:req.t,end:end.t,event:end.row.eventId,motor:disp.row.normalizedRequest.type,target:disp.row.normalizedRequest.targetId,paid:end.row.result.durationSeconds,token:req.row.token}];});
}
const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),paid=intervals(d),counters={},queries=[];eq(d.proofDiagnostics.length,0);
 for(const actor of d.final.map(x=>x.id)){
  const stream=d.heldHandlingFrames.filter(x=>x.actor===actor),peer=d.final.find(x=>x.id!==actor).id,own=[];
  for(const interval of paid.filter(e=>e.actor===actor)){
   const fs=stream.filter(x=>x.t>interval.start&&x.t<interval.end&&x.epoch===interval.epoch&&x.scene===interval.scene&&x.own.visibility==='handling'&&x.own.item.id===interval.target);
   if(fs.length<MIN||fs.some((v,i)=>i&&v.t-fs[i-1].t!==15))continue;
   // For paid work with a moving origin or invisible path we abstain,
   // rather than stitching disjoint frames together.
   if(fs[0].t-interval.start>15||interval.end-fs.at(-1).t>15)continue;
   const x=features(fs.map(v=>v.own));if(!x)continue;
   ok(interval.paid>0);eq(interval.actor,actor);ok(fs.every(v=>v.own.item.id===interval.target));own.push({...interval,x});inc(counters,'own-completed-templates');
  }
  let previous=null,seg=[];
  const finish=(next)=>{
   if(!seg.length)return;
   const start=seg[0],end=seg.at(-1),id=start.peer.item.id;if(!previous||previous.t!==start.t-15||previous.epoch!==start.epoch||previous.scene!==start.scene||previous.peer.visibility==='handling'||!next||next.t!==end.t+15||next.epoch!==end.epoch||next.scene!==end.scene||next.peer.visibility==='handling'){inc(counters,'unbounded-peer-episode');seg=[];return;}
   // Require visible presence at both boundaries; unknown hand pose is
   // not evidence that the peer was visible. Independently recorded
   // frame establishes peer body visibility, not private motor state.
   const before=d.frames.find(f=>f.actor===actor&&f.t===previous.t),after=d.frames.find(f=>f.actor===actor&&f.t===next.t);
   if(before?.peer?.id!==peer||after?.peer?.id!==peer){inc(counters,'peer-boundary-invisible');seg=[];return;}
   const x=features(seg.map(v=>v.peer));if(!x){inc(counters,'too-short-peer-episode');seg=[];return;}
   const earlier=own.filter(r=>r.end<start.t&&r.epoch===start.epoch&&r.scene===start.scene).slice(-MAX);ok(earlier.every(r=>r.actor===actor&&r.end<start.t&&r.epoch===start.epoch&&r.scene===start.scene));const z=predict(earlier,x);for(const o of z.options)ok(o.events.every(e=>earlier.some(r=>r.event===e&&r.motor===o.motor)));inc(counters,z.reason);
   // Offline only: identify actual paid peer action covering the visible
   // episode. The learner has never accessed this label or receipt.
   const matches=paid.filter(r=>r.actor===peer&&r.target===id&&r.scene===start.scene&&r.start<start.t&&r.end>end.t&&start.t-r.start<=15&&r.end-end.t<=15);
   if(matches.length!==1){inc(counters,'truth-ambiguous-or-partial');seg=[];return;}
   eq(matches[0].actor,peer);ok(matches[0].paid>0);const actual=matches[0].motor;inc(counters,'complete-peer-truth');if(z.reason==='tentative-own-pattern-match')inc(counters,z.motor===actual?'correct':'incorrect');
   queries.push({actor,peer,start:start.t,end:end.t,target:id,actual,prediction:z,ownEarlier:earlier.length,truthEvent:matches[0].event});
   seg=[];
  };
  for(let j=0;j<stream.length;j++){
   const f=stream[j],old=stream[j-1];
   if(f.peer.visibility==='handling'){
    if(!seg.length){previous=old;seg=[f];}
    else if(old&&f.t===old.t+15&&f.epoch===old.epoch&&f.scene===old.scene&&f.peer.item.id===old.peer.item.id)seg.push(f);
    else {finish(f);previous=old;seg=[f];}
   }else if(seg.length)finish(f);
  }
  if(seg.length)finish(null);
 }
 out.push({seed:d.site.ecologySeed,counters,queries});
}
const result={checks,analysisOnly:true,authority:false,rules:{samples:N,minFrames:MIN,maxOwn:MAX,minimumDistinctTargets:2,maxOwnDistance:2.5,minSeparation:1},out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,counters:x.counters}))}));
