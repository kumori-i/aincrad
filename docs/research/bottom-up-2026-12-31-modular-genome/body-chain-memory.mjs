// Learning a conditional connection from own acquisition -> handling ->
// internal feedback. Host attests the actual receipt chain, not a task score.
export const BODY_CHAIN_RULES=Object.freeze({limit:64,minimumDistinctSources:2});
const needs=['hunger','thirst','energy'],str=x=>typeof x==='string'&&x.length>0,positive=x=>Number.isSafeInteger(x)&&x>0;
const distinct=rs=>[...new Map(rs.map(r=>[r.sourceTarget,r])).values()];
const adverse=r=>r.pain!=='none'||r.effect==='discomfort';
export function createBodyChainMemory(actor,session,epoch,attest){
 if(!str(actor)||!str(session)||!Number.isSafeInteger(epoch)||typeof attest!=='function')throw TypeError('invalid trusted chain port');
 let records=[],lastAt=-Infinity,lastEvent=0,closed=false;
 function receive(evidence){
  if(closed)return null;
  const r=attest(actor,evidence);
  if(!r||r.actor!==actor||r.session!==session||r.epoch!==epoch||!['scene','sourceCue','sourceTarget','outputCue','outputTarget','firstMotor','secondMotor','ingestionId','feedbackId'].every(k=>str(r[k]))||!positive(r.firstEvent)||!positive(r.secondEvent)||!positive(r.recognitionEvent)||!(r.firstEvent<r.secondEvent&&r.secondEvent<r.recognitionEvent&&r.recognitionEvent>lastEvent)||!Number.isFinite(r.acquiredAt)||!Number.isFinite(r.sampledAt)||!Number.isFinite(r.recognizedAt)||!(r.acquiredAt<r.sampledAt&&r.sampledAt<r.recognizedAt&&r.recognizedAt>=lastAt)||!['sustained','water relief','discomfort','no noticeable change'].includes(r.effect)||!needs.every(k=>['easing','unchanged'].includes(r[k]))||!['none','aching','hurting'].includes(r.pain))return null;
  records.push(structuredClone(r));if(records.length>BODY_CHAIN_RULES.limit)records.shift();lastAt=r.recognizedAt;lastEvent=r.recognitionEvent;return structuredClone(r);
 }
 function expect(q){
  if(closed||q?.actor!==actor||q.session!==session||q.epoch!==epoch||!['scene','sourceTarget','sourceCue','firstMotor'].every(k=>str(q[k]))||!Number.isFinite(q.at))return null;
  const earlier=records.filter(r=>r.scene===q.scene&&r.sourceCue===q.sourceCue&&r.firstMotor===q.firstMotor&&r.sourceTarget!==q.sourceTarget&&r.recognizedAt<q.at);
  const groups=new Map();
  for(const r of earlier){const key=JSON.stringify([r.outputCue,r.secondMotor]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
  const paths=[];
  for(const [key,rs] of groups){
   const [outputCue,secondMotor]=JSON.parse(key),effects={};
   // Body feedback is multi-dimensional. No noticed change is not a failed
   // meal or adverse consequence. Each need needs distinct positive sources.
   for(const need of needs){
    const supports=distinct(rs.filter(r=>r[need]==='easing'&&!adverse(r)));
    const harms=distinct(rs.filter(adverse));
    effects[need]={reason:harms.length?'observed-adverse':supports.length>=BODY_CHAIN_RULES.minimumDistinctSources?'conditional-relief':'insufficient-evidence',supports:supports.map(r=>({sourceTarget:r.sourceTarget,recognitionEvent:r.recognitionEvent,recognizedAt:r.recognizedAt})),harms:harms.map(r=>({sourceTarget:r.sourceTarget,recognitionEvent:r.recognitionEvent,recognizedAt:r.recognizedAt}))};
   }
   paths.push({outputCue,secondMotor,effects});
  }
  return {paths:structuredClone(paths),guaranteed:false};
 }
 return Object.freeze({receive,expect,inspect:()=>structuredClone(records),close(){closed=true;records=[];}});
}
