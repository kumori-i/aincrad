import fs from 'node:fs';import a from 'node:assert/strict';import {observePeerNewHeldAppearance} from './peer-new-held-appearance.mjs';import {visibleCustodyTransition} from './visible-custody-transition.mjs';import {observedChange,distance} from './peer-cue.mjs';
const key=JSON.stringify,same=(x,y)=>key(x)===key(y);let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);
 const byActor=new Map(),byQuery=new Map(),byMenu=new Map(),byToken=new Map(),byRequest=new Map(),byContact=new Map(),episodes=[];
 for(const f of d.frames){if(!byActor.has(f.actor))byActor.set(f.actor,[]);byActor.get(f.actor).push(f);}
 for(const c of d.contacts){if(!byContact.has(c.actorId))byContact.set(c.actorId,[]);byContact.get(c.actorId).push(c);}
 for(const q of d.peerRouteQueries)byQuery.set(key([q.actor,q.t]),q);
 for(const m of d.menus)byMenu.set(key([m.view.actor,m.t]),m);
 for(const row of d.rows){const k=key(row.row.token);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(row);if(row.row.kind==='request')byRequest.set(key([row.actorId,row.t]),row);}
 for(const dec of d.decisions){
  if(dec.need!=='understanding'||dec.action.type!=='move')continue;
  const q=byQuery.get(key([dec.actor,dec.t]));if(!q||q.distance<=80||q.distance>400||distance(dec.action.target,q.peer.position)>80)continue;
  const m=byMenu.get(key([dec.actor,dec.t]));ok(m?.actualMatch&&same(m.actual,dec.action));eq(m.view.position,q.position);eq(q.distance,distance(q.position,q.peer.position));
  const prior=byActor.get(dec.actor).find(f=>f.t===q.prior.t&&f.epoch===dec.epoch&&f.scene===q.scope.scene);ok(prior?.awake&&same(prior.position,q.position)&&same(prior.peer,q.prior.peer));ok(q.t-prior.t<=15&&q.t>prior.t);
  const activeInquiry=(d.peerInquirySelections??[]).some(g=>g.actor===dec.actor&&g.t===dec.t&&g.activate&&same(g.actual,dec.action));
  const r=byRequest.get(key([dec.actor,dec.t]));ok(r);const req=r.row,rs=byToken.get(key(req.token)),dispatch=rs.find(x=>x.row.kind==='dispatch-return')?.row,completion=rs.find(x=>x.row.kind==='completion')??null;ok(dispatch);eq(req.token.actor,dec.actor);eq(req.token.epoch,dec.epoch);eq(req.token.session,q.scope.session);eq(req.start.at,dec.at);eq(req.start.position,q.position);eq(dispatch.normalizedRequest,dec.action);
  const z={actor:dec.actor,session:q.scope.session,epoch:dec.epoch,scene:q.scope.scene,peer:q.peer.id,t:dec.t,at:dec.at,initialDistance:q.distance,initialPeerPosition:q.peer.position,destination:dec.action.target,activeInquiry,priorAppearance:q.priorAppearance,body:q.body,receipt:null,exposure:null};
  if(!dispatch.admitted||dispatch.threw){z.receipt={reason:'not-admitted'};episodes.push(z);continue;}
  if(!completion){z.receipt={reason:rs.some(x=>x.row.kind==='censored')?'censored':'horizon'};episodes.push(z);continue;}
  const end=completion.row;eq(end.request,dec.action);eq(end.link,'exact-active-or-synchronous-request');eq(end.end.scene,q.scope.scene);eq(end.end.epoch,dec.epoch);ok(req.recordSequence<dispatch.recordSequence&&dispatch.recordSequence<end.recordSequence);ok(Number.isFinite(end.result.durationSeconds)&&end.result.durationSeconds>0&&end.result.durationSeconds<=end.end.at-dec.at+1e-7);
  const paid=Number.isFinite(end.result.distance)&&end.result.distance>0;
  z.receipt={reason:paid?'paid-movement':'paid-no-displacement',event:end.eventId,endTick:completion.t,endAt:end.end.at,endPosition:end.end.position,duration:end.result.durationSeconds,distance:end.result.distance,code:end.result.code,arrived:end.result.ok===true&&end.result.code==='ARRIVED'&&end.arrival?.reported===true,remainingToEarlierPeer:distance(end.end.position,q.peer.position)};
  episodes.push(z);
 }
 for(const z of episodes.filter(r=>r.receipt.reason==='paid-movement')){
  const f=byActor.get(z.actor),start=z.receipt.endTick,end=start+1800,next=episodes.find(r=>r.actor===z.actor&&r.epoch===z.epoch&&r.scene===z.scene&&r.receipt.reason==='paid-movement'&&r.receipt.endTick>start&&r.receipt.endTick<end)?.receipt.endTick??end,stop=Math.min(end,next),frames=f.filter(x=>x.t>=start&&x.t<stop),first=frames[0],full=stop===end&&frames.length===120&&frames.every((x,i)=>x.awake&&x.epoch===z.epoch&&x.scene===z.scene&&(!i||x.t-frames[i-1].t===15));
  const current=first&&first.t-start<15&&first.awake&&first.epoch===z.epoch&&first.scene===z.scene&&first.peer?.id===z.peer?{at:first.at,position:first.peer.position,distance:distance(first.position,first.peer.position)}:null;
  const visible=frames.filter(x=>x.awake&&x.epoch===z.epoch&&x.scene===z.scene&&x.peer?.id===z.peer),near=visible.filter(x=>distance(x.position,x.peer.position)<=80),events=[];
  for(let i=1;i<frames.length;i++){const a0=frames[i-1],b=frames[i];if(a0.peer?.id!==z.peer||b.peer?.id!==z.peer||b.epoch!==z.epoch||b.scene!==z.scene)continue;
   const overlaps=(byContact.get(z.actor)??[]).filter(c=>c.completion.token.epoch===z.epoch&&c.start.scene===z.scene&&c.t<=b.t&&c.endTick>a0.t),own=overlaps.map(c=>c.request.targetId),unknown=a0.ownLocalContact?.visibility==='radius'||b.ownLocalContact?.visibility==='radius';
   if(unknown)continue;
   const types=[];const held=observePeerNewHeldAppearance(a0,b,own.length>0);if(held.reason==='new-visible-peer-held-item'){const live=d.peerAppearanceObserved.find(h=>h.observer===z.actor&&h.epoch===z.epoch&&h.scene===z.scene&&h.t===held.t&&h.target===held.target);ok(live);eq(live,{...held,session:z.session});types.push({type:'new-held-appearance',entity:held.target,cue:held.cue});}
   const custody=visibleCustodyTransition(a0,b,own);if(custody.reason==='visible-custody-transition')types.push({type:'same-source-custody',entity:custody.source,cue:custody.cue});
   const change=observedChange(a0,b,own);if(change.reason==='visible-change-near-peer')types.push({type:'visible-source-change',entity:change.source,cue:change.appearance});
   if(types.length)events.push({t:b.t,at:b.at,uncertain:true,types});
  }
  z.exposure={completeAwakeWindow:full,truncatedByNextPaidApproach:stop!==end,expectedFrames:Math.ceil((stop-start)/15),actualFrames:frames.length,observedPeerFrames:visible.length,nearPeerFrames:near.length,peerAtFirstPostCompletionFrame:current,observedChangeWindows:events,classification:events.length?'personally-witnessed-change':!full?'incomplete-observation-window':!visible.length?'peer-not-observed':'no-change-witnessed'};
 }
 const counts={};for(const r of episodes){const k=r.exposure?.classification??r.receipt.reason;counts[k]=(counts[k]??0)+1;}
 out.push({seed:d.site.ecologySeed,arm:d.peerInquiryArm??'read-only-baseline',counts,episodes});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,arm:x.arm,counts:x.counts,activeInquiry:x.episodes.filter(r=>r.activeInquiry)}))}));
