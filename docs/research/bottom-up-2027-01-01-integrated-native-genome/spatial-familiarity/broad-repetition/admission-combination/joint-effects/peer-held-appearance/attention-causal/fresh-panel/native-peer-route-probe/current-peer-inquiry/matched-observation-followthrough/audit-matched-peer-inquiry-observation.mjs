import fs from 'node:fs';import a from 'node:assert/strict';import {observePeerNewHeldAppearance} from './peer-new-held-appearance.mjs';import {visibleCustodyTransition} from './visible-custody-transition.mjs';import {observedChange,distance} from './peer-cue.mjs';
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=x=>{a.ok(x);checks++},key=JSON.stringify;
const [proof,...runs]=process.argv.slice(3).map(p=>JSON.parse(fs.readFileSync(p)));eq(runs.length,3);for(const d of runs){eq(d.site.ecologySeed,proof.seed);eq(d.proofDiagnostics.length,0);}
const active=runs[0],g=proof.gate;
function witnesses(d,start,end){const actor=g.actor,peer=g.choice.peer.id,f=d.frames.filter(x=>x.actor===actor&&x.epoch===g.prior.epoch&&x.scene===g.prior.scene&&x.t>=start&&x.t<end),contacts=d.contacts.filter(c=>c.actorId===actor),visible=f.filter(x=>x.awake&&x.peer?.id===peer),near=visible.filter(x=>distance(x.position,x.peer.position)<=80),events=[];
 for(let i=1;i<f.length;i++){const a0=f[i-1],b=f[i];if(a0.peer?.id!==peer||b.peer?.id!==peer||a0.ownLocalContact?.visibility==='radius'||b.ownLocalContact?.visibility==='radius')continue;
  const own=contacts.filter(c=>c.completion.token.epoch===g.prior.epoch&&c.start.scene===g.prior.scene&&c.t<=b.t&&c.endTick>a0.t).map(c=>c.request.targetId),types=[];
  const held=observePeerNewHeldAppearance(a0,b,own.length>0);if(held.reason==='new-visible-peer-held-item'){const live=d.peerAppearanceObserved.find(h=>h.observer===actor&&h.t===held.t&&h.target===held.target);ok(live);eq(live,{...held,session:g.prior.session});types.push({type:'new-held-appearance',entity:held.target,cue:held.cue});}
  const custody=visibleCustodyTransition(a0,b,own);if(custody.reason==='visible-custody-transition')types.push({type:'same-source-custody',entity:custody.source,cue:custody.cue});
  const change=observedChange(a0,b,own);if(change.reason==='visible-change-near-peer')types.push({type:'visible-source-change',entity:change.source,cue:change.appearance});
  if(types.length)events.push({t:b.t,at:b.at,uncertain:true,types});
 }
 return {frames:f.length,visible:visible.length,near:near.length,events};
}
let result={checks,seed:proof.seed,authority:false,gate:null};
if(g){const p=proof.arms[0].paid;ok(p?.receipt);const endRow=active.rows.find(x=>x.actorId===g.actor&&x.row.kind==='completion'&&key(x.row.token)===key(p.receipt.token));ok(endRow);eq(endRow.row.end.at,p.receipt.endAt);
 const start=endRow.t,end=start+1800,arms=runs.map((d,i)=>({arm:d.peerInquiryArm,window:witnesses(d,start,end),later:witnesses(d,end,Infinity)}));
 eq(arms[1].window,arms[2].window);eq(arms[1].later,arms[2].later);
 const distinct=arms[0].window.events.flatMap(w=>w.types.map(z=>({at:w.at,...z,sameEntityTypeInControlWindow:arms[1].window.events.some(y=>y.types.some(x=>x.type===z.type&&x.entity===z.entity)),sameEntityTypeLaterControl:arms[1].later.events.find(y=>y.types.some(x=>x.type===z.type&&x.entity===z.entity))?.at??null})));
 result={checks,seed:proof.seed,authority:false,gate:{actor:g.actor,at:g.at,activePaidEndAt:p.receipt.endAt,windowTicks:[start,end],arms:arms.map(x=>({arm:x.arm,window:x.window,laterCount:x.later.events.length})),activeWitnessComparison:distinct}};
}
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
