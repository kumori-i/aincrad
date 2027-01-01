// Observer-only adapter: collect complete nonoverlapping future sensory
// windows as they actually finish, then update the actor's own portable
// expectation. No physical choice, hidden peer state or reward.
import {createOwnVisibilityContinuityMemory} from './own-visibility-continuity-memory.mjs';
const H=300,R=400,K=['actor','epoch','scene'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),match=(s,f)=>f&&K.every(k=>s[k]===f[k]),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const features=(current,previous)=>({rangeFraction:dist(current.position,current.peer.position)/R,radialFractionPerSecond:previous?.peer?.id===current.peer.id&&previous.awake&&previous.epoch===current.epoch&&previous.scene===current.scene&&current.at>previous.at&&current.at-previous.at<=.5+1e-8?(dist(current.position,current.peer.position)-dist(previous.position,previous.peer.position))/R/(current.at-previous.at):null});
export function createNativeVisibilityContinuityPort(scope){
 const s=Object.freeze({...scope}),frames=[],training=[],queries=[],stats={trainingStarts:0,trainingCensored:0,trainingReceived:0,trainingLosses:0,queries:0,rejected:0};
 let pending=null,allow=null,finished=false;
 const model=createOwnVisibilityContinuityMemory(s,H,(_,x)=>allow===x?x:null);
 function frame(f){
  if(finished||!match(s,f)||!Number.isSafeInteger(f.t)||frames.length&&f.t<=frames.at(-1).t){stats.rejected++;return;}
  const pr={actor:f.actor,epoch:f.epoch,scene:f.scene,t:f.t,at:f.at,position:structuredClone(f.position),peer:structuredClone(f.peer??null),awake:f.awake===true};frames.push(pr);if(frames.length>24)frames.shift();
  if(pending&&pr.t>=pending.startTick+H){
   const x=pending;pending=null;const future=frames.filter(z=>z.t>x.startTick&&z.t<=x.startTick+H);
   const complete=future.length===20&&future[0].t-x.startTick<=15&&future.every((z,i)=>z.awake&&match(s,z)&&(!i||z.t-future[i-1].t===15));
   if(!complete){stats.trainingCensored++;}
   else{const row={...s,source:x.source,startTick:x.startTick,recognizedTick:x.startTick+H,visibleAtStart:true,complete:true,loss:future.some(z=>z.peer?.id!==x.source),features:x.features,provenance:'own-visible-continuity-observation',authority:false};
    allow=row;const accepted=model.receive(row);allow=null;if(accepted.reason!=='retained-own-visibility-window')throw Error('native visibility memory rejected attested window: '+accepted.reason);
    training.push(row);stats.trainingReceived++;if(row.loss)stats.trainingLosses++;
   }
  }
  if(pr.awake&&pr.peer?.id&&(pr.t-15)%H===0){if(pending)throw Error('overlapping native visibility windows');stats.trainingStarts++;pending={source:pr.peer.id,startTick:pr.t,features:features(pr,frames.at(-3))};}
 }
 function query(q){
  const p=frames.at(-1);if(finished||!same(q.scope,s)||!p||p.t!==q.prior.t||!same(p.peer,q.prior.peer)||!same(p.position,q.position)||q.t<=p.t||q.t-p.t>15||!q.peer?.id){stats.rejected++;return null;}
  const curr={...s,t:q.t,at:q.at,position:q.position,peer:q.peer,awake:true},f=features(curr,frames.at(-2)),prediction=model.predict({...s,source:q.peer.id,t:q.t,visible:true,features:f});
  const result={t:q.t,at:q.at,actor:s.actor,features:f,prediction};queries.push(result);stats.queries++;return result;
 }
 function finish(){if(!finished){if(pending)stats.trainingCensored++;pending=null;finished=true;}return {scope:s,stats:structuredClone(stats),training:structuredClone(training),queries:structuredClone(queries),finalMemory:model.inspect()};}
 return Object.freeze({frame,query,finish,close(){finish();model.close();}});
}
