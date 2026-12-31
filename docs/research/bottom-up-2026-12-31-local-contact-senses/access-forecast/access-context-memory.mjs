// Private generic prediction of a physically observable access result.
// World supplies attestations, not rewards or peer intentions.
const str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite;
const fields=['actor','session','epoch','scene'],labels=['access-confirmed','contended-confirmed'];
export const ACCESS_CONTEXT_RULES=Object.freeze({limit:64,priorMass:3,prior:1});
export function createAccessContextMemory(scope,attest){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||typeof attest!=='function')throw new TypeError('invalid availability predictor scope');
 const s=Object.freeze({actor:scope.actor,session:scope.session,epoch:scope.epoch,scene:scope.scene});
 let records=[],last=-Infinity,events=new Set(),closed=false;
 const own=r=>r&&fields.every(k=>r[k]===s[k]),valid=q=>own(q)&&str(q.target)&&str(q.context)&&finite(q.at)&&Number.isSafeInteger(q.t);
 function record(evidence){
  if(closed)return null;const r=attest(s.actor,evidence);
  if(!valid(r)||!Number.isSafeInteger(r.event)||events.has(r.event)||r.t<last||!labels.includes(r.effect)||!finite(r.paid)||r.paid<=0)return null;
  const out={...s,event:r.event,t:r.t,at:r.at,target:r.target,context:r.context,effect:r.effect,paid:r.paid};
  last=out.t;events.add(out.event);records.push(out);
  if(records.length>ACCESS_CONTEXT_RULES.limit){const old=records.shift();events.delete(old.event);}
  return structuredClone(out);
 }
 const probability=rs=>(1+rs.filter(r=>r.effect==='contended-confirmed').length)/(2+rs.length);
 const distinct=rs=>[...new Map(rs.map(r=>[r.target,r])).values()];
 function predict(q){
  if(closed||!valid(q))return null;
  const earlier=records.filter(r=>r.target!==q.target&&r.t<q.t&&r.at<q.at),general=distinct(earlier),specific=distinct(earlier.filter(r=>r.context===q.context)),other=distinct(earlier.filter(r=>r.context!==q.context&&!specific.some(s=>s.target===r.target)));
  const baseline=probability(general),exact=probability(specific),prior=probability(other),hierarchical=specific.length?(specific.filter(r=>r.effect==='contended-confirmed').length+ACCESS_CONTEXT_RULES.priorMass*prior)/(specific.length+ACCESS_CONTEXT_RULES.priorMass):baseline;
  return {uniform:.5,general:baseline,context:exact,hierarchical,specificCount:specific.length,otherCount:other.length,generalCount:general.length,specificEvents:specific.map(r=>r.event),otherEvents:other.map(r=>r.event)};
 }
 return Object.freeze({record,predict,inspect:()=>structuredClone(records),close(){closed=true;records=[];events.clear();}});
}
