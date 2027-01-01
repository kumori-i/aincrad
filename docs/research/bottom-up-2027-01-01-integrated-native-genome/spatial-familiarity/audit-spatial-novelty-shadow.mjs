import fs from 'node:fs';import a from 'node:assert/strict';import {assessSpatialNovelty} from './spatial-novelty-arbitration.mjs';
const key=JSON.stringify,same=(x,y)=>key(x)===key(y);let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.plannedSeconds,600);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const menus=new Map(d.menus.map(m=>[key([m.view.actor,m.t]),m])),counts={},offers=[],inc=k=>counts[k]=(counts[k]??0)+1;
 for(const q of d.spatialRoutes){
  const m=menus.get(key([q.actor,q.t]));ok(m);eq(m.actual,q.selected);const base=m.trace.choices[m.trace.selected];eq(base.action,m.actual);
  // This is a stricter prospective own-success protection. Only earlier
  // actor-owned, same-session/epoch actual typed records are considered.
  const contactTarget=base.action.targetId??base.origin?.objectId??null;
  const own=m.records.filter(r=>r.actor===q.actor&&r.session===q.scope.session&&r.epoch===q.scope.epoch&&r.at<q.at);
  const known=!!contactTarget&&own.some(r=>r.target===contactTarget&&r.kind==='change'&&(base.action.type==='move'||r.verb===base.action.type));
  const v={...q.scope,at:q.at,position:q.position,body:q.body,lifecycle:'AWAKE',optional:m.need==='understanding'&&m.actualMatch,protected:m.trace.selected!==0||m.trace.selected===m.trace.sequence||m.trace.selected===m.trace.freeHand,used:false,currentKnownUseful:known,base:{action:base.action,score:base.score},candidates:q.candidates,routes:q.result};
  // Exact actual native observer proposals only; no fabricated option.
  const z=assessSpatialNovelty(q.scope,v,(_,r)=>q.result.find(x=>same(x,r))??null);eq(z.authority,false);inc(z.reason);
  if(z.reason==='eligible'){ok(z.choice.score>base.score);offers.push({actor:q.actor,t:q.t,at:q.at,scope:q.scope,body:q.body,base:z.base,choice:z.choice});}
 }
 out.push({seed:d.site.ecologySeed,counts,offers});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out,interpretation:'read-only prospective deterministic existing route novelty comparator, no policy or selected action change'},null,2)+'\n');
console.log(JSON.stringify(out.map(r=>({seed:r.seed,counts:r.counts,offers:r.offers.length,first:r.offers[0]}))));
