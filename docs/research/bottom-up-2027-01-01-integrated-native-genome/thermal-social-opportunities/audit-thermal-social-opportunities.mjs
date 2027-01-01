// Offline host diagnostic only. A peer's true thermal warning is NEVER
// projected to the observer. Identify actual simultaneous visible-body
// opportunities where a future numeric physical reflex could be useful.
import fs from 'node:fs';import a from 'node:assert/strict';
const warn=x=>['shivering','dangerously cold','overheated','dangerously hot'].includes(x),mode=x=>['shivering','dangerously cold'].includes(x)?'cold':['overheated','dangerously hot'].includes(x)?'hot':null;
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;},ok=x=>{a.ok(x);checks++;};
const out=[];
for(const path of process.argv.slice(2,-1)){
 const d=JSON.parse(fs.readFileSync(path)),freeze=d.site.ecologySeed,actorFrames=new Map(),bodyMap=new Map(),actors=d.final.map(x=>x.id);
 for(const f of d.frames)actorFrames.set(f.actor+':'+f.t,f);
 for(const b of d.bodySamples)bodyMap.set(b.actor+':'+b.t,b);
 const candidates=[],transitions=[],counts={bodySamples:d.bodySamples.length,visiblePeerSamples:0,peerWarningObservedPositions:0,observerPreviouslyExperiencedSameMode:0,observerNotCurrentlyWarned:0,observerCalibratedAndNotCurrentlyWarned:0,strictContinuousPeerConditionTransitions:0};
 for(const ob of d.bodySamples){
  const f=actorFrames.get(ob.actor+':'+ob.t);ok(f&&f.epoch===ob.epoch);eq(f.position,ob.position);
  if(!f.peer||!f.awake)continue;
  const peer=bodyMap.get(f.peer.id+':'+ob.t),pf=actorFrames.get(f.peer.id+':'+ob.t);ok(peer&&pf);eq(f.peer.position,pf.position);counts.visiblePeerSamples++;
  if(warn(peer.body.thermal)){
   counts.peerWarningObservedPositions++;
   const ownEarlier=d.bodySamples.filter(x=>x.actor===ob.actor&&x.epoch===ob.epoch&&x.t<ob.t&&mode(x.body.thermal)===mode(peer.body.thermal));
   if(ownEarlier.length)counts.observerPreviouslyExperiencedSameMode++;
   if(!warn(ob.body.thermal))counts.observerNotCurrentlyWarned++;
   if(ownEarlier.length&&!warn(ob.body.thermal)){
    counts.observerCalibratedAndNotCurrentlyWarned++;
    candidates.push({t:ob.t,at:f.at,observer:ob.actor,peer:peer.actor,observerOwnEarlierWarningTick:ownEarlier[0].t,observerBody:ob.body.thermal,peerPrivateDiagnosticOnly:peer.body.thermal,range:Math.hypot(f.position.x-pf.position.x,f.position.y-pf.position.y)});
   }
  }
  const before=bodyMap.get(f.peer.id+':'+(ob.t-600)),old=actorFrames.get(ob.actor+':'+(ob.t-600));
  if(!before||!old||old.epoch!==f.epoch||old.peer?.id!==f.peer.id||before.epoch!==peer.epoch||before.body.thermal===peer.body.thermal||(!warn(before.body.thermal)&&!warn(peer.body.thermal)))continue;
  let continuous=true;
  for(let t=ob.t-600;t<=ob.t;t+=15){const v=actorFrames.get(ob.actor+':'+t);if(!v?.awake||v.epoch!==ob.epoch||v.scene!==f.scene||v.peer?.id!==f.peer.id){continuous=false;break;}}
  if(!continuous)continue;
  const earlierOwn=d.bodySamples.filter(x=>x.actor===ob.actor&&x.epoch===ob.epoch&&x.t<ob.t-600&&mode(x.body.thermal)===mode(warn(before.body.thermal)?before.body.thermal:peer.body.thermal));
  counts.strictContinuousPeerConditionTransitions++;
  transitions.push({observer:ob.actor,peer:f.peer.id,beforeAt:old.at,afterAt:f.at,observerEarlierOwnCalibration:earlierOwn.length,observerOwnCondition:ob.body.thermal,peerPrivateDiagnosticBefore:before.body.thermal,peerPrivateDiagnosticAfter:peer.body.thermal});
 }
 // Pairs have shared starts and are not independent samples; report each arm
 // separately, and never infer a thermal observation from hidden true state.
 out.push({seed:freeze,arm:d.thermalArm,counts,candidates,transitions});
}
const result={checks,out,scope:'Diagnostic joint state alignment only. Existing observer can see the body, not its private thermal category. No numeric reflex was projected, no inference, causal learning, or policy enabled.'};
fs.writeFileSync(process.argv.at(-1),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({checks,out:out.map(x=>({...x,candidates:x.candidates.length,transitions:x.transitions}))},null,2));
