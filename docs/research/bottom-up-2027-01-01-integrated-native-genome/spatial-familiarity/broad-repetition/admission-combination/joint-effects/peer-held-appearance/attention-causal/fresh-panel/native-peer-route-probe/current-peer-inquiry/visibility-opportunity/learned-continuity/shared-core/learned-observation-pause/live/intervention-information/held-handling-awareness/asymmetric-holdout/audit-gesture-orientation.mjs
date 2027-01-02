// Synthetic sensor-coordinate robustness diagnostic, not native changes:
// rotate complete observed trajectories by deterministic independent
// angles selected without knowledge of motor or result. Compare current
// body-relative coordinates with a first-visible-own-axis normalized
// representation. Both learn only from earlier paid own trajectories.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {features,predict} from './private-held-gesture.mjs';
const key=x=>JSON.stringify(x),inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const ok=x=>{a.ok(x);checks++},eq=(x,y)=>{a.deepEqual(x,y);checks++};
const angle=(seed,actor,start,arm)=>2*Math.PI*parseInt(createHash('sha256').update(key(['orientation-holdout-v1',seed,actor,start,arm])).digest('hex').slice(0,8),16)/0x100000000;
function rot(x,phi){const c=Math.cos(phi),s=Math.sin(phi),out=[];for(let i=0;i<x.length;i+=2)out.push(c*x[i]-s*x[i+1],s*x[i]+c*x[i+1]);return out;}
function normalized(x){const [a,b]=x;if(Math.hypot(a,b)<2)return null;return rot(x,-Math.atan2(b,a));}
function classify(records,x){if(!x)return {reason:'invalid-orientation-reference'};return predict(records.filter(r=>r.x),x);}
const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),counters={},rows=[];
 const native=[];for(const p of d.heldGestureLive)for(const q of p.queries){native.push({p,q});}
 const receipts=new Map();for(const x of d.rows){const k=key(x.row.token);if(!receipts.has(k))receipts.set(k,[]);receipts.get(k).push(x);}
 const paid=[...receipts.values()].flatMap(xs=>{const r=xs.find(x=>x.row.kind==='request'),z=xs.find(x=>x.row.kind==='dispatch-return'),e=xs.find(x=>x.row.kind==='completion');return r&&z?.row.admitted&&!z.row.threw&&e?.row.result.durationSeconds>0?[{actor:r.actorId,start:r.t,end:e.t,event:e.row.eventId,target:z.row.normalizedRequest.targetId,motor:z.row.normalizedRequest.type}]:[];});
 for(const {p,q} of native){
  const frames=d.heldHandlingFrames.filter(x=>x.actor===q.actor&&x.t>=q.start&&x.t<=q.end&&x.peer.visibility==='handling'&&x.peer.item.id===q.target);
  if(frames.length<4)continue;const x=features(frames.map(x=>x.peer));ok(x&&x.length===16);
  const truth=paid.filter(r=>r.actor===q.peer&&r.target===q.target&&r.start<q.start&&r.end>q.end&&q.start-r.start<=15&&r.end-q.end<=15);if(truth.length!==1){inc(counters,'truth-partial');continue;}
  const actual=truth[0].motor,prior=p.templates.filter(r=>r.end<q.start&&r.epoch===frames[0].epoch&&r.scene===frames[0].scene).slice(-64);
  eq(predict(prior,x),q.prediction);const anchored=classify(prior.map(r=>({...r,x:normalized(r.x)})),normalized(x));
  const variants=[{name:'native-fixed-axis',z:q.prediction},{name:'native-first-axis-normalized',z:anchored}];
  for(const arm of [0,1]){
   const qx=rot(x,angle(d.site.ecologySeed,q.peer,q.start,arm)),pr=prior.map(r=>({...r,x:rot(r.x,angle(d.site.ecologySeed,r.actor,r.start,arm))}));
   variants.push({name:'rotated-raw-'+arm,z:classify(pr,qx)},{name:'rotated-normalized-'+arm,z:classify(pr.map(r=>({...r,x:normalized(r.x)})),normalized(qx))});
  }
  for(const v of variants){const k=v.name+'-';if(v.z.reason!=='tentative-own-pattern-match')inc(counters,k+'abstained');else inc(counters,k+(v.z.motor===actual?'correct':'wrong'));}
  rows.push({actor:q.actor,peer:q.peer,start:q.start,end:q.end,actual,variants:variants.map(v=>({name:v.name,motor:v.z.motor??null,reason:v.z.reason}))});
 }
 out.push({seed:d.site.ecologySeed,counters,complete:rows.length,rows});
}
const result={checks,analysisOnly:true,syntheticOrientationTest:true,authority:false,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,complete:x.complete,counters:x.counters}))}));
