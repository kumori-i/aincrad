// An uncertain, single-source procedure hypothesis from earlier private
// bodily consequences. Host provides current needs and available motor
// vocabulary. Never labels a new object edible or chooses an action.
export const TENTATIVE_TRANSFER_RULES=Object.freeze({minimumDistinctIngestions:2});
const str=x=>typeof x==='string'&&x.length>0,same=(q,r)=>r&&['actor','session','epoch','scene'].every(k=>r[k]===q[k]);
export function tentativeBodyTransfer(records,q){
 const no=reason=>({reason,evidence:[],supportedMotors:[]});
 if(!Array.isArray(records)||!q||!['actor','session','scene','sourceTarget','sourceCue','secondMotor'].every(k=>str(q[k]))||!Number.isSafeInteger(q.epoch)||!Number.isFinite(q.at)||!Array.isArray(q.needs)||!q.needs.length||!q.needs.every(str)||!Array.isArray(q.acquireMotors)||!q.acquireMotors.every(str))return no('invalid-query');
 const own=records.filter(r=>same(q,r)&&Number.isFinite(r.recognizedAt)&&r.recognizedAt<q.at&&r.sourceCue===q.sourceCue);
 if(own.some(r=>r.sourceTarget===q.sourceTarget))return no('already-known-source');
 if(own.some(r=>r.effect==='discomfort'||r.pain!=='none'))return no('own-adverse');
 const current=own.filter(r=>str(r.sourceTarget)&&str(r.ingestionId)&&q.needs.some(n=>r[n]==='easing')&&r.secondMotor===q.secondMotor&&q.acquireMotors.includes(r.firstMotor));
 if(new Set(current.map(r=>r.sourceTarget)).size!==1)return no('no-single-source-support');
 const supportedMotors=[...new Set(current.map(r=>r.firstMotor))].filter(m=>new Set(current.filter(r=>r.firstMotor===m).map(r=>r.ingestionId)).size>=TENTATIVE_TRANSFER_RULES.minimumDistinctIngestions);
 return {reason:'single-source-hypothesis',evidence:structuredClone(current),supportedMotors,uncertain:true};
}
