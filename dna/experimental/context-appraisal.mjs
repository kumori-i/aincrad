// Interoceptive surprise localized by an individual's actual perceived
// situation, not a semantic object label, inferred causation or task reward.
import {APPRAISAL_RULES as R} from './functional-appraisal.mjs';
export const CONTEXT_APPRAISAL_RULES=Object.freeze({recentLimit:R.identityLimit,gain:R.gain,halfLife:R.halfLives.predictionSurprise});
const str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite;
const scopeKeys=['actor','session','epoch','scene'],scopeOk=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,same=(s,r)=>r&&scopeKeys.every(k=>r[k]===s[k]);
const decay=(value,dt)=>value*2**(-dt/CONTEXT_APPRAISAL_RULES.halfLife);
function summarize(records,at){
 let value=0,last=null;
 for(const r of records){if(last!==null)value=decay(value,r.at-last);value+=(1-value)*CONTEXT_APPRAISAL_RULES.gain*r.strength;last=r.at;}
 return {value:last===null?0:decay(value,at-last),count:records.length,events:records.map(r=>r.event),lastAt:last};
}
export function createContextAppraisal(scope,attest){
 if(!scopeOk(scope)||typeof attest!=='function')throw TypeError('Missing own appraisal scope');
 const s=Object.freeze(Object.fromEntries(scopeKeys.map(k=>[k,scope[k]])));let records=[],lastAt=null,lastSequence=0,global=0,evicted=0,closed=false;
 function receive(evidence){
  if(closed)return null;
  const r=attest(s.actor,evidence);
  if(!same(s,r)||!str(r.cue)||!str(r.target)||!str(r.motor)||!Number.isSafeInteger(r.event)||r.event<=0||!Number.isSafeInteger(r.sequence)||r.sequence<=lastSequence||!finite(r.at)||r.at<0||lastAt!==null&&r.at<lastAt||!finite(r.probability)||r.probability<=0||r.probability>1)return null;
  if(records.some(x=>x.event===r.event))return null;
  const q={...s,cue:r.cue,target:r.target,motor:r.motor,event:r.event,sequence:r.sequence,at:r.at,strength:1-r.probability};
  global=(lastAt===null?0:decay(global,q.at-lastAt));global+=(1-global)*CONTEXT_APPRAISAL_RULES.gain*q.strength;
  lastAt=q.at;lastSequence=q.sequence;records.push(q);if(records.length>CONTEXT_APPRAISAL_RULES.recentLimit){records.shift();evicted++;}
  return structuredClone(q);
 }
 function query(q){
  if(closed||!same(s,q)||!str(q.cue)||!str(q.target)||!str(q.motor)||!finite(q.at)||q.at<0||lastAt!==null&&q.at<lastAt)return null;
  const sameTarget=records.filter(r=>r.target===q.target&&r.cue===q.cue),sameCueOther=records.filter(r=>r.target!==q.target&&r.cue===q.cue);
  return {global:lastAt===null?0:decay(global,q.at-lastAt),target:summarize(sameTarget,q.at),targetMotor:summarize(sameTarget.filter(r=>r.motor===q.motor),q.at),cueOther:summarize(sameCueOther,q.at),cueMotorOther:summarize(sameCueOther.filter(r=>r.motor===q.motor),q.at)};
 }
 return Object.freeze({receive,query,inspect:()=>structuredClone(records),stats:()=>({records:records.length,evicted,lastAt,lastSequence}),close(){closed=true;records=[];global=0;lastAt=null;lastSequence=0;}});
}
