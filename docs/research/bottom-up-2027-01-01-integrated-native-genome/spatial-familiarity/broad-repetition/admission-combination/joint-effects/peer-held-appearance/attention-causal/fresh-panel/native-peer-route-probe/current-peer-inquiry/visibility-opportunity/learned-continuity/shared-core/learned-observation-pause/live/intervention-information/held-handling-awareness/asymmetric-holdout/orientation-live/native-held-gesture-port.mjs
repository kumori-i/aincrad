import {normalizedVector,chooseOrientationExpert} from './orientation-geometry.mjs';
// Actor-private actual native sensory memory. Training uses only this
// individual's exact admitted and completed own movement, not peer
// requests, outcomes, or private states. Peer observation contains
// numerical hand/object geometry and visible peer identity only.
import {features,predict} from './private-held-gesture.mjs';
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),key=x=>JSON.stringify(x),MIN=4,MAX=64;
export function createNativeHeldGesturePort(scope){
 const ownFrames=[],templates=[],queries=[],calibrations=[],pending=new Map();let previous=null,seg=[],before=null,priorAtStart=[],expertAtStart=null;
 function finish(next){
  if(!seg.length)return;
  const start=seg[0],end=seg.at(-1),id=start.peer.item.id;
  if(before&&before.t===start.t-15&&before.epoch===start.epoch&&before.scene===start.scene&&before.peer.visibility!=='handling'&&next&&next.t===end.t+15&&next.epoch===end.epoch&&next.scene===end.scene&&next.peer.visibility!=='handling'&&before.visiblePeer&&before.visiblePeer===next.visiblePeer&&seg.every(f=>f.visiblePeer===before.visiblePeer)){
   const x=features(seg.map(f=>f.peer));
   if(x){const raw=predict(priorAtStart,x),nx=normalizedVector(x),normalized=nx?predict(priorAtStart.filter(r=>r.normalized).map(r=>({...r,x:r.normalized})),nx):{reason:'invalid-orientation-reference',options:[]},which=expertAtStart.selected,z=which==='normalized'?normalized:raw;queries.push({actor:scope.actor,peer:before.visiblePeer,start:start.t,end:end.t,target:id,prediction:z,raw,normalized,expert:expertAtStart,ownEarlier:priorAtStart.length});}
  }
  seg=[];priorAtStart=[];
 }
 function frame(f,visiblePeer){
  if(f.actor!==scope.actor||f.epoch!==scope.epoch)return;
  const current={...structuredClone(f),visiblePeer:visiblePeer??null};
  ownFrames.push(current);while(ownFrames.length>512)ownFrames.shift();
  if(current.peer.visibility==='handling'){
   if(!seg.length){before=previous;seg=[current];priorAtStart=templates.filter(r=>r.end<current.t&&r.epoch===current.epoch&&r.scene===current.scene).slice(-MAX);expertAtStart=chooseOrientationExpert(calibrations.filter(r=>r.end<current.t&&r.scene===current.scene&&r.epoch===current.epoch));}
   else if(previous&&current.t===previous.t+15&&current.epoch===previous.epoch&&current.scene===previous.scene&&current.peer.item.id===previous.peer.item.id)seg.push(current);
   else {finish(current);before=previous;seg=[current];priorAtStart=templates.filter(r=>r.end<current.t&&r.epoch===current.epoch&&r.scene===current.scene).slice(-MAX);expertAtStart=chooseOrientationExpert(calibrations.filter(r=>r.end<current.t&&r.scene===current.scene&&r.epoch===current.epoch));}
  }else if(seg.length)finish(current);
  previous=current;
 }
 function capture(t,row){
  if(row.token?.actor!==scope.actor||row.token.session!==scope.session||row.token.epoch!==scope.epoch)return;
  const k=key(row.token);
  if(row.kind==='request'){pending.set(k,{t,request:row});return;}
  const p=pending.get(k);if(!p)return;
  if(row.kind==='dispatch-return'){if(row.admitted&&!row.threw)p.dispatch=row;else pending.delete(k);return;}
  if(row.kind==='censored'){pending.delete(k);return;}
  if(row.kind!=='completion')return;
  pending.delete(k);
  if(!p.dispatch||row.link!=='exact-active-or-synchronous-request'||!same(p.dispatch.normalizedRequest,row.request)||!Number.isFinite(row.result?.durationSeconds)||row.result.durationSeconds<=0||row.result.durationSeconds>row.end.at-p.request.start.at+1e-8||p.request.start.scene!==row.end.scene||p.request.start.epoch!==scope.epoch||row.end.epoch!==scope.epoch||!(p.request.recordSequence<p.dispatch.recordSequence&&p.dispatch.recordSequence<row.recordSequence))return;
  const interval={actor:scope.actor,epoch:scope.epoch,scene:p.request.start.scene,start:p.t,end:t,event:row.eventId,motor:row.request.type,target:row.request.targetId,paid:row.result.durationSeconds,token:row.token};
  const fs=ownFrames.filter(x=>x.t>interval.start&&x.t<interval.end&&x.epoch===interval.epoch&&x.scene===interval.scene&&x.own.visibility==='handling'&&x.own.item.id===interval.target);
  if(fs.length<MIN||fs.some((v,i)=>i&&v.t-fs[i-1].t!==15)||fs[0].t-interval.start>15||interval.end-fs.at(-1).t>15)return;
  const x=features(fs.map(v=>v.own));if(!x)return;const earlier=templates.filter(r=>r.end<interval.start&&r.epoch===interval.epoch&&r.scene===interval.scene).slice(-MAX),nx=normalizedVector(x),raw=predict(earlier,x),normalized=nx?predict(earlier.filter(r=>r.normalized).map(r=>({...r,x:r.normalized})),nx):{reason:'invalid-orientation-reference',options:[]};calibrations.push({scene:interval.scene,epoch:interval.epoch,start:interval.start,end:interval.end,event:interval.event,actual:interval.motor,raw,normalized});templates.push({...interval,x,normalized:nx});
 }
 return Object.freeze({frame,capture,finish:()=>({scope,templates:structuredClone(templates),queries:structuredClone(queries),calibrations:structuredClone(calibrations)})});
}
