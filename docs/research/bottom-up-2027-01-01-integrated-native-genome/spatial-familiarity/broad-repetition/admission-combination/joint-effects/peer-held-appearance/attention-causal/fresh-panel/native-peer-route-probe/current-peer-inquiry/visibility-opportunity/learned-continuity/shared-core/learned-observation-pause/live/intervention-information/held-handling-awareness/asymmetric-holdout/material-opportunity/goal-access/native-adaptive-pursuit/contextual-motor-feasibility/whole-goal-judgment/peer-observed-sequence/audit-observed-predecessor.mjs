import fs from 'node:fs';import a from 'node:assert/strict';import {observedPredecessorAssociation as infer} from './observed-predecessor-association.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';
const cue=x=>JSON.stringify([x.shape,x.color,x.texture]),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);let checks=0;const ok=x=>{a.ok(x);checks++;},eq=(x,y)=>{a.deepEqual(x,y);checks++;};
const all=[];for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),fm=new Map(d.frames.map(x=>[x.actor+':'+x.t,x])),rows=[];
 for(const e of d.peerAppearanceObserved){
  const b=fm.get(e.observer+':'+e.begin),n=fm.get(e.observer+':'+e.t);ok(b?.awake&&n?.awake&&b.peer?.id===e.peer&&n.peer?.id===e.peer);eq(e.t-e.begin,15);
  const prior=[];
  for(const c of d.contacts){if(c.actorId!==e.observer||c.endTick>=e.begin||c.start.epoch!==e.epoch||c.start.scene!==e.scene)continue;const proof=classifyTypedOutcome(e.observer,c);if(!proof.ok||!['material-detached','custody-acquired'].includes(proof.effect))continue;const target=c.start.objects.find(o=>o.id===c.request.targetId);if(!target)continue;prior.push({event:proof.eventId,endTick:c.endTick,reach:dist(c.start.position,target.position),effect:proof.effect});}
  const map=o=>({id:o.id,position:o.position,cue:cue(o.appearance),count:o.count}),input={before:{at:b.at,objects:b.objects.map(map),newHeld:null},after:{at:n.at,objects:n.objects.map(map),newHeld:e.target},visiblePeer:b.peer.position,observerStill:b.ownMotor?.visibility==='still'&&n.ownMotor?.visibility==='still',peerHandling:b.peerMotor?.visibility==='pose',ownPriorReach:prior.length?Math.max(...prior.map(x=>x.reach)):null};
  const result=infer(input);let actual=null;
  // The peer's private action/receipt is exclusively an evaluation label.
  // Do not accept or discard model input using it.
  for(const c of d.contacts){if(c.actorId!==e.peer||c.endTick<=e.begin||c.endTick>e.t||c.start.epoch!==e.epoch||c.start.scene!==e.scene)continue;const p=classifyTypedOutcome(e.peer,c);if(!p.ok||p.effect!=='material-detached'||p.evidence.successor.id!==e.target)continue;actual={source:c.request.targetId,output:p.evidence.successor.id,event:p.eventId,motor:c.request.type};}
  const terminalCandidates=d.contacts.filter(c=>c.actorId===e.peer&&c.endTick>e.begin&&c.endTick<=e.t&&c.completion?.result?.ok===true&&c.completion.result.code==='piece_detached'&&c.completion.result.materialId===e.target).map(c=>({source:c.request.targetId,target:c.completion.result.materialId,motor:c.request.type,event:c.completion.eventId}));
  rows.push({observer:e.observer,peer:e.peer,t:e.t,target:e.target,cue:e.cue,prior,input,result,actual,terminalCandidates});
 }
 const pred=rows.filter(r=>r.result.reason==='tentative-visible-predecessor'),verifiable=pred.filter(r=>r.actual),res={seed:d.site.ecologySeed,arm:d.routeArm,appearances:rows.length,predictions:pred.length,verifiable:verifiable.length,correct:verifiable.filter(r=>r.result.source===r.actual.source&&r.result.output===r.actual.output).length,terminalConsistent:pred.filter(r=>r.terminalCandidates.length===1&&r.terminalCandidates[0].source===r.result.source&&r.terminalCandidates[0].target===r.result.output).length,reasons:Object.fromEntries([...new Set(rows.map(r=>r.result.reason))].map(k=>[k,rows.filter(r=>r.result.reason===k).length])),rows};all.push(res);console.log(JSON.stringify({...res,rows:undefined}));
}
const total={checks,lives:all.length};for(const k of ['appearances','predictions','verifiable','correct','terminalConsistent'])total[k]=all.reduce((s,x)=>s+x[k],0);fs.writeFileSync(process.argv[2],JSON.stringify({total,lives:all},null,2)+'\n');console.log(JSON.stringify(total));
