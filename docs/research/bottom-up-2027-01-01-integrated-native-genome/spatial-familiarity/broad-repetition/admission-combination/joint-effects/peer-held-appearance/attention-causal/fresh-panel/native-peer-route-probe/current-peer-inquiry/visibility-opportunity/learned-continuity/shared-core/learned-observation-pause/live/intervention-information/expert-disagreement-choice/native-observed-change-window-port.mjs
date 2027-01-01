// Own observer receives only personally visible frames and current own
// overlap signals. Learn witnessed physical-change availability, not
// peer action, hidden outcome, reward or choice.
import {createOwnObservedWindowPredictor} from './own-observed-window-predictor.mjs';
import {observedChange,distance} from './peer-cue.mjs';import {observePeerNewHeldAppearance} from './peer-new-held-appearance.mjs';import {visibleCustodyTransition} from './visible-custody-transition.mjs';
const H=300,R=400,K=['actor','epoch','scene'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),match=(s,f)=>f&&K.every(k=>s[k]===f[k]);
const ctx=(frame,range)=>({coarse:frame.peerLocalContact?.visibility==='radius'||frame.peerMotor?.visibility==='pose'?'visible-contact-pose':frame.peerMotor?.visibility==='still'?'no-visible-contact-pose':'unknown-pose',fine:range/R<.5?'inner':range/R<.8?'middle':'edge'});
export function createNativeObservedChangeWindowPort(scope){
 const s=Object.freeze({...scope}),frames=[],recentEvents=[],witnesses=[],training=[],queries=[],stats={observedChangeWindows:0,trainingStarts:0,trainingCensored:0,trainingReceived:0,trainingChanges:0,queries:0,rejected:0};let pending=null,permit=null,finished=false;
 const memory=createOwnObservedWindowPredictor(s,H,(_,x)=>x===permit?x:null);
 function frame(f,ownOverlap=[]){
  if(finished||!match(s,f)||!Number.isSafeInteger(f.t)||frames.length&&f.t<=frames.at(-1).t||!Array.isArray(ownOverlap)){stats.rejected++;return;}
  const a0=frames.at(-1),b=structuredClone(f);frames.push(b);if(frames.length>24)frames.shift();
  if(a0?.awake&&b.awake&&a0.peer?.id&&a0.peer.id===b.peer?.id&&a0.ownLocalContact?.visibility!=='radius'&&b.ownLocalContact?.visibility!=='radius'){
   const types=[],held=observePeerNewHeldAppearance(a0,b,ownOverlap.length>0),custody=visibleCustodyTransition(a0,b,ownOverlap),change=observedChange(a0,b,ownOverlap);
   if(held.reason==='new-visible-peer-held-item')types.push('new-held-appearance');
   if(custody.reason==='visible-custody-transition')types.push('same-source-custody');
   if(change.reason==='visible-change-near-peer')types.push('visible-source-change');
   if(types.length){const w={source:b.peer.id,begin:a0.t,end:b.t,types};witnesses.push(w);recentEvents.push(w);stats.observedChangeWindows++;}
  }
  while(recentEvents.length&&recentEvents[0].end<b.t-H)recentEvents.shift();
  if(pending&&b.t>=pending.startTick+H){const x=pending;pending=null;const future=frames.filter(z=>z.t>x.startTick&&z.t<=x.startTick+H),complete=future.length===20&&future[0].t-x.startTick<=15&&future.every((z,i)=>z.awake&&match(s,z)&&(!i||z.t-future[i-1].t===15));
   if(!complete)stats.trainingCensored++;
   else{const row={...s,source:x.source,startTick:x.startTick,recognizedTick:x.startTick+H,observedAtStart:true,complete:true,eventOccurred:recentEvents.some(w=>w.source===x.source&&w.begin>=x.startTick&&w.end<=x.startTick+H),context:x.context,authority:false,provenance:'own-observed-window'};
    permit=row;const z=memory.receive(row);permit=null;if(z.reason!=='retained-own-observed-window')throw Error('own observed change window rejected: '+z.reason);training.push(row);stats.trainingReceived++;if(row.eventOccurred)stats.trainingChanges++;}
  }
  if(b.awake&&b.peer?.id&&(b.t-15)%H===0){if(pending)throw Error('overlapping new observed change window');stats.trainingStarts++;pending={source:b.peer.id,startTick:b.t,context:ctx(b,distance(b.position,b.peer.position))};}
 }
 function query(q){const p=frames.at(-1);if(finished||!same(q.scope,s)||!p||p.t!==q.prior.t||!same(p.peer,q.prior.peer)||!same(p.position,q.position)||q.t<=p.t||q.t-p.t>15||!q.peer?.id){stats.rejected++;return null;}
  const context=ctx(p,q.distance),prediction=memory.predict({...s,source:q.peer.id,t:q.t,observed:true,context}),z={actor:s.actor,t:q.t,at:q.at,context,prediction};queries.push(z);stats.queries++;return z;
 }
 function finish(){if(!finished){if(pending)stats.trainingCensored++;pending=null;finished=true;}return {scope:s,stats:structuredClone(stats),witnesses:structuredClone(witnesses),training:structuredClone(training),queries:structuredClone(queries),finalMemory:memory.inspect()};}
 return Object.freeze({frame,query,finish,witnessesAt(t){return structuredClone(witnesses.filter(w=>w.end===t));},completedTrainingAt(t){return structuredClone(training.filter(w=>w.recognizedTick===t));},close(){finish();memory.close();}});
}
