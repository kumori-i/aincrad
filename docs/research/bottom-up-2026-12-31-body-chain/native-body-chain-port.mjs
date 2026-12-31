// Research host adapter: trusted native actor-local projection validates
// retained acquisition / sample / ingestion / recognition events and continuity;
// independently cross-check paid capture and physical acquisition.
import {createProcedureExperience} from './source/src/procedure-experience.js';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {cue} from './peer-cue.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const reject=reason=>({ok:false,reason});
export function projectBodyChains(n,contacts,rows){
 if(!n||!Array.isArray(contacts)||!Array.isArray(rows))return reject('invalid-host-input');
 const actor=n.id,projection=createProcedureExperience({...n,mode:'discovery',memory:{experience:n.experience}});
 if(projection.status!=='assessed')return reject(projection.reason);
 const own=contacts.filter(c=>c.actorId===actor),captures=rows.filter(r=>r.actorId===actor),records=[],stats={};
 const inc=k=>stats[k]=(stats[k]??0)+1;
 for(const e of projection.episodes){
  inc(e.proofStatus);
  if(e.proofStatus!=='retained-direct-chain'||!e.acquisition)continue;
  const ac=own.filter(c=>c.completion?.eventId===e.acquisition.actionId&&c.completion.token.epoch===n.epoch);
  if(ac.length!==1){inc('missing-or-ambiguous-paid-acquisition');continue;}
  const p=classifyTypedOutcome(actor,ac[0]),t=ac[0].completion.token;
  if(!p.ok||!['material-detached','custody-acquired'].includes(p.effect)||p.clock.endedAt!==e.acquisition.at||p.request.type!==e.acquisition.type||p.request.targetId!==e.acquisition.targetId||(p.effect==='material-detached'?p.successor:p.heldTarget)!==e.materialId){inc('unjustified-acquisition');continue;}
  const output=p.effect==='material-detached'?p.evidence.successor:p.evidence.sourceAfter;
  if(!output||output.id!==e.materialId||!cue(output)||!cue(p.evidence.sourceBefore)){inc('unobserved-output');continue;}
  for(const s of e.samples){
   inc('direct-samples');
   const sc=captures.filter(x=>x.row.kind==='completion'&&x.row.eventId===s.actionId&&x.row.token.epoch===n.epoch);
   if(sc.length!==1){inc('missing-or-ambiguous-paid-sample');continue;}
   const row=sc[0].row,token=row.token,linked=captures.filter(x=>same(x.row.token,token)).map(x=>x.row);
   const begin=linked.filter(r=>r.kind==='request'),dispatch=linked.filter(r=>r.kind==='dispatch-return');
   const req={type:s.type,targetId:s.targetId},r=row.result;
   if(begin.length!==1||dispatch.length!==1||token.actor!==actor||token.session!==t.session||token.epoch!==t.epoch||token.sequence<=t.sequence||!(begin[0].recordSequence<dispatch[0].recordSequence&&dispatch[0].recordSequence<row.recordSequence)||dispatch[0].admitted!==true||dispatch[0].threw!==false||row.link!=='exact-active-or-synchronous-request'||!same(dispatch[0].normalizedRequest,req)||!same(row.request,req)||s.type!=='sample'||s.targetId!==e.materialId||r.ok!==true||r.code!=='SWALLOWED'||r.ingestionId!==s.ingestionId||row.end.at!==s.at||begin[0].start.scene!==p.evidence.sourceBefore.scene||row.end.scene!==begin[0].start.scene||begin[0].start.epoch!==n.epoch||row.end.epoch!==n.epoch||!(begin[0].start.at>=e.acquisition.at&&row.end.at>begin[0].start.at)||!Number.isFinite(r.durationSeconds)||!(r.durationSeconds>0&&r.durationSeconds<=row.end.at-begin[0].start.at+1e-8)){
    inc('unjustified-paid-sample');continue;
   }
   inc('paid-direct-sample');
   if(!s.observedEffects.length)inc('unresolved-sample');
   for(const f of s.observedEffects){
    // The existing projector already checked canonical feedback and
    // recognition identity, sample continuity, and uniqueness in the
    // actor's retained ledger. Retain observed dimensions, not inferred value.
    if(!(f.recognizedAt>s.at&&f.recognitionId>s.actionId)){inc('non-delayed-or-invalid-feedback');continue;}
    const record={actor,session:t.session,epoch:t.epoch,scene:begin[0].start.scene,sourceTarget:p.request.targetId,sourceCue:cue(p.evidence.sourceBefore),firstMotor:p.request.type,firstEvent:p.eventId,acquiredAt:p.clock.endedAt,outputTarget:e.materialId,outputCue:cue(output),secondMotor:s.type,secondEvent:s.actionId,sampledAt:s.at,ingestionId:s.ingestionId,feedbackId:f.id,recognitionEvent:f.recognitionId,recognizedAt:f.recognizedAt,effect:f.effect,hunger:f.hunger,thirst:f.thirst,energy:f.energy,pain:f.pain};
    records.push(record);inc('certified-feedback');
   }
  }
 }
 records.sort((a,b)=>a.recognitionEvent-b.recognitionEvent||a.recognizedAt-b.recognizedAt);
 if(new Set(records.map(r=>r.recognitionEvent)).size!==records.length)return reject('ambiguous-recognition');
 return {ok:true,actor,records,stats,evidenceGaps:projection.evidenceGaps};
}
