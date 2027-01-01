// Read-only diagnosis of where frozen curiosity gates abstain. No candidate
// scores, body thresholds, planner decisions or native behavior changed.
import fs from 'node:fs';import a from 'node:assert/strict';import {assessSpatialNovelty,SPATIAL_NOVELTY_RULES as R} from './spatial-novelty-arbitration.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),key=JSON.stringify;
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const out=[];for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const reasons={},candidateReasons={},windowReasons={},hist={},inc=(v,k,n=1)=>v[k]=(v[k]??0)+n,scored=[];let eligibleWindows=0;
 for(const q of d.noveltyQueries){
  const v=q.v,z=assessSpatialNovelty(q.scope,v,(_,r)=>v.routes.find(o=>same(o,r))??null);eq(z,q.z);inc(reasons,z.reason);
  if(!['eligible','no-new-route-outranks-ordinary-option'].includes(z.reason))continue;eligibleWindows++;
  const local=new Set();const add=k=>{inc(candidateReasons,k);local.add(k);};
  for(const c of v.candidates){
   const r=v.routes.find(x=>x.id===c.id);const distance=dist(v.position,c.position);
   ok(distance>R.near&&distance<=R.vision);ok(Math.abs(distance-c.distance)<1e-7);
   if(!r){add('planner-never-offered');continue;}
   eq(c.position,r.position);
   if(!r.option){add('no-native-route');continue;}
   eq(r.option.type,'move');if(dist(r.option.target,c.position)>R.near){add('native-route-not-near');continue;}
   if(same(r.option,v.base.action)){add('ordinary-incumbent-already-targets-location');continue;}
   const score=R.base-distance/R.distanceScale,gap=score-v.base.score;inc(hist,r.alreadyOffered?'already-offered-rank':'new-route-rank');
   if(r.alreadyOffered){add(gap>0?'already-offered-and-raw-score-would-win':'already-offered-and-raw-score-not-higher');}
   else {add(gap>0?'new-route-outranks':'new-route-does-not-outrank');}
   scored.push({actor:q.actor,t:q.t,at:v.at,id:c.id,position:c.position,base:v.base,alreadyOffered:r.alreadyOffered,score,gap,option:r.option});
  }
  for(const k of local)inc(windowReasons,k);
  if(z.reason==='eligible')ok(local.has('new-route-outranks'));else ok(!local.has('new-route-outranks'));
 }
 const gaps=scored.filter(r=>!r.alreadyOffered).map(r=>r.gap).sort((a,b)=>a-b);
 out.push({seed:d.site.ecologySeed,arm:d.noveltyArm,windows:d.noveltyQueries.length,eligibleBodyAndIncumbentWindows:eligibleWindows,reasons,candidateReasons,windowReasons,scored:hist,newRouteScoreGap:gaps.length?{count:gaps.length,min:gaps[0],median:gaps[Math.floor(gaps.length/2)],max:gaps.at(-1)}:null,aboveBaseAlreadyOffered:scored.filter(r=>r.alreadyOffered&&r.gap>0)});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');console.log(JSON.stringify(out.map(x=>({...x,aboveBaseAlreadyOffered:x.aboveBaseAlreadyOffered.length}))));
