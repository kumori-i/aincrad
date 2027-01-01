import {CONTEXT_APPRAISAL_RULES as R} from './context-appraisal.mjs';
// Pure eligibility test; the caller supplies an already arbitrated
// candidate and read-only owned context. No choice rank is returned.
export function contextAttentionGate(proposal,reading){
 if(proposal?.reason!=='eligible'||proposal.kind!=='attention'||proposal.assemblyModule!=='attention')return {reason:'existing-rank-retained'};
 if(!reading?.state||!reading.q||proposal.choice?.action?.targetId!==reading.q.target||proposal.choice.action.type!==reading.q.motor)return {reason:'no-context'};
 const {target,targetMotor}=reading.state,age=reading.q.at-target.lastAt;
 if(!target?.count||!Number.isFinite(target.value)||target.value<=0||!Number.isFinite(target.lastAt)||!(age>0&&age<=R.halfLife))return {reason:'no-recent-source-bound-surprise'};
 if(!targetMotor||targetMotor.count!==0)return {reason:'motor-already-experienced-on-source'};
 return {reason:'eligible',targetEvents:[...target.events],age,value:target.value};
}
