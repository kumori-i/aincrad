// Analysis-only coverage audit: actual private native acquisition
// receipts are used to measure what an observer could see, NEVER passed
// to the observer or used to provide peer labels. Distinguish absent
// proximity, sampled occlusion, grip display limitations, and usable
// observation; no new social behavior or assumed peer intention.
import fs from 'node:fs';import a from 'node:assert/strict';import {attestCustodyConsequence,CUSTODY_EFFECTS} from './native-own-custody-consequence.mjs';import {observePeerNewHeldAppearance} from './peer-new-held-appearance.mjs';import {visibleCustodyTransition} from './visible-custody-transition.mjs';
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},key=JSON.stringify,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),visibleSlots=f=>Array.isArray(f?.grips)&&f.grips.length===2&&f.grips.every(g=>g.visibility==='empty'||g.visibility==='occupied'),held=f=>f?.grips?.filter(g=>g.visibility==='occupied').map(g=>g.body.id)??[],inc=(o,k)=>o[k]=(o[k]??0)+1;
const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const actors=[...new Set(d.frames.map(f=>f.actor))],byActor=new Map(),coverage={},events=[];
 for(const f of d.frames){if(!byActor.has(f.actor))byActor.set(f.actor,[]);byActor.get(f.actor).push(f);}
 const contactsBy=new Map(actors.map(a=>[a,d.contacts.filter(c=>c.actorId===a)]));
 for(const actor of actors){
  const frames=byActor.get(actor),aw=frames.filter(f=>f.awake),peer=aw.filter(f=>f.peer?.id),grips=peer.filter(visibleSlots),near=peer.filter(f=>dist(f.position,f.peer.position)<=80);
  coverage[actor]={frames:frames.length,awakeFrames:aw.length,peerVisibleFrames:peer.length,bothGripsVisibleFrames:grips.length,peerWithin80Frames:near.length,firstPeerAt:peer[0]?.at??null,lastPeerAt:peer.at(-1)?.at??null,observerReceiptCoverage:{}};
 }
 for(const c of d.contacts){
  const r=attestCustodyConsequence(c.actorId,c);if(!r||r.effect!==CUSTODY_EFFECTS[0]||!r.output)continue;
  for(const observer of actors.filter(a=>a!==c.actorId)){
   const f=byActor.get(observer),a=f.findLast(q=>q.t<c.endTick),b=f.find(q=>q.t>=c.endTick),detail={observer,peer:c.actorId,event:r.event,at:r.at,target:r.output,source:r.target,priorFrame:a?.t??null,laterFrame:b?.t??null,reason:null};
   // These private receipt fields are analysis labels only, not observations.
   if(!a||!b||b.t-a.t!==15||a.epoch!==b.epoch||a.scene!==b.scene||a.scene!==r.scene||!a.awake||!b.awake)detail.reason='no-sampled-coherent-observer-window';
   else if(a.peer?.id!==c.actorId||b.peer?.id!==c.actorId)detail.reason='peer-not-continuously-covisible';
   else if(!visibleSlots(a)||!visibleSlots(b))detail.reason='one-or-more-grips-unknown';
   else if(!held(b).includes(r.output))detail.reason='new-item-not-in-observed-grip';
   else if(held(a).includes(r.output))detail.reason='item-already-observed-held';
   else {
    const ownOverlap=(contactsBy.get(observer)??[]).some(c=>c.completion.token.epoch===b.epoch&&c.start.scene===b.scene&&c.t<=b.t&&c.endTick>a.t)||a.ownLocalContact?.visibility==='radius'||b.ownLocalContact?.visibility==='radius';
    const either=observePeerNewHeldAppearance(a,b,ownOverlap),identity=visibleCustodyTransition(a,b,ownOverlap?[r.output]:[]);
    if(either.reason==='new-visible-peer-held-item'&&either.target===r.output){eq(either.source,null);eq(either.motor,null);detail.reason='qualified-new-held-appearance';}
    else if(identity.reason==='visible-custody-transition'&&identity.source===r.output){detail.reason='qualified-identical-source-custody';}
    else detail.reason='visible-grip-change-unqualified:'+either.reason;
   }
   inc(coverage[observer].observerReceiptCoverage,detail.reason);events.push(detail);
  }
 }
 out.push({seed:d.site.ecologySeed,arm:d.peerAppearanceArm??d.jointArm??d.noveltyArm??null,seconds:d.seconds,coverage,events});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({events,...r})=>({...r,acquisitionObserverWindows:events.length}))}));
