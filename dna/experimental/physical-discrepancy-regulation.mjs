// A functional internal regulation signal: compare a previously learned
// expected effect with actual personally funded work and observed effect.
// It neither asserts subjective frustration nor assigns a reward/skill
// failure. Bounded, private, per-active-segment; no action authority.
export const PHYSICAL_DISCREPANCY_RULES=Object.freeze({minimumPaid:1-1e-9,lowNetFraction:.20,requiredConsecutive:2});
const R=PHYSICAL_DISCREPANCY_RULES,finite=Number.isFinite,str=x=>typeof x==='string'&&x.length>0&&x.length<=160,K=['actor','session','epoch','scene','receipt'],match=(s,r)=>r&&K.every(k=>s[k]===r[k]),res=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function createPhysicalDiscrepancyRegulation(scope,attestWindow){
 if(!scope||!['actor','session','scene','receipt'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||typeof attestWindow!=='function')throw TypeError('private active physical discrepancy scope');
 const s=structuredClone(scope);let priorIndex=-1,priorEnd=-Infinity,consecutive=0,pressure=0,closed=false;
 function receive(e){
  if(closed)return res('closed');let w;try{w=attestWindow(s,e);}catch{return res('unattested');}
  if(!match(s,w)||!Number.isSafeInteger(w.index)||w.index<0||w.index<priorIndex||!finite(w.startAt)||!finite(w.endAt)||w.startAt<priorEnd-1e-7||!(w.endAt>w.startAt)||!finite(w.paid)||w.paid<R.minimumPaid||!finite(w.propulsion)||w.propulsion<0||!finite(w.signed)||Math.abs(w.signed)>w.propulsion+1e-6||!finite(w.netClosure)||(w.expectedRate!==null&&!finite(w.expectedRate)))return res('invalid-window');
  if(w.index!==priorIndex){consecutive=0;pressure=0;}priorIndex=w.index;priorEnd=w.endAt;
  const expected=w.expectedRate===null?null:w.expectedRate*w.paid;
  if(expected===null||!(expected>0)){consecutive=0;pressure=0;return res('no-positive-learned-physical-expectation',{pressure,consecutive,expected});}
  const mismatch=w.netClosure<expected*R.lowNetFraction&&w.propulsion>=expected&&w.signed>0;
  if(mismatch){consecutive++;pressure=Math.min(1,consecutive/R.requiredConsecutive);}else{consecutive=0;pressure=0;}
  return res(consecutive>=R.requiredConsecutive?'sustained-own-effect-discrepancy':mismatch?'first-own-effect-discrepancy':'observed-effect-not-in-conflict',{pressure,consecutive,expected,actual:w.netClosure,paid:w.paid,propulsion:w.propulsion});
 }
 return Object.freeze({receive,inspect:()=>({pressure,consecutive,priorIndex,priorEnd}),close(){closed=true;consecutive=0;pressure=0;}});
}
