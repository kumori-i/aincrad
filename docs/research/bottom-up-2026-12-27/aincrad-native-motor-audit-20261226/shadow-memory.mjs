import {newNativeEvidenceLedger} from './native-evidence.mjs';
const fingerprint=o=>{
 const a=o?.appearance;
 return a&&['shape','color','texture'].every(k=>typeof a[k]==='string')?JSON.stringify([a.shape,a.color,a.texture]):null;
};
// Positive-only prototype, same cap and appearance/verb evidence as frozen
// portable learner. No read of the world, reward, source kind or peer memory.
export function createShadowMemory(actor,session,epoch,{limit=64,cap=1.5}={}){
 if(typeof actor!=='string'||typeof session!=='string'||!Number.isSafeInteger(epoch)||!Number.isInteger(limit)||limit<1||!Number.isFinite(cap)||cap<=0)throw Error('invalid scope');
 const ledger=newNativeEvidenceLedger(actor),records=[];
 let closed=false;
 function receive(contact){
  const t=contact?.completion?.token;
  if(closed||t?.actor!==actor||t?.session!==session||t?.epoch!==epoch)return {ok:false,reason:'wrong-scope'};
  const result=ledger.receive(contact);if(!result.ok)return result;
  const before=result.evidence.sourceBefore,after=result.evidence.sourceAfter,cue=fingerprint(before);
  if(!cue||cue!==fingerprint(after)||!Number.isFinite(before.count)||before.count<=0)return {ok:false,reason:'unusable-cue'};
  const record={actor,session,epoch,event:result.eventId,sequence:t.sequence,at:result.clock.endedAt,paidSeconds:result.clock.paidSeconds,wallSeconds:result.clock.wallSeconds,cue,verb:result.request.type,target:result.request.targetId,successor:result.successor,kind:'change'};
  records.push(record);if(records.length>limit)records.shift();
  return {ok:true,record:structuredClone(record)};
 }
 function rank(scope,cs,views){
  if(closed||scope?.actor!==actor||scope.session!==session||scope.epoch!==epoch||!Number.isFinite(scope.elapsed)||!Array.isArray(cs)||!Array.isArray(views)||!cs.length||cs.some(c=>!Number.isFinite(c.score)||!c.action))return null;
  const sorted=cs.map((c,index)=>({...c,index})).sort((a,b)=>b.score-a.score),base=sorted[0];
  const seen=id=>views.find(o=>o.id===id&&o.scene===scope.scene);
  const latest=(c,o)=>records.filter(r=>r.at<scope.elapsed&&r.cue===fingerprint(o)&&r.verb===c.action.type).at(-1);
  const bc=seen(base.action.targetId),br=latest(base,bc);
  if(br&&bc?.count>0)return null;
  for(const candidate of sorted.slice(1)){
   const gap=base.score-candidate.score;if(gap>=cap)break;if(!(gap>0))continue;
   const o=seen(candidate.action.targetId),r=latest(candidate,o);
   if(r&&o?.count>0&&r.target!==o.id)return structuredClone({base,candidate,gap,evidence:r});
  }
  return null;
 }
 return Object.freeze({receive,rank,inspect:()=>structuredClone(records),close(){closed=true;records.length=0;}});
}
