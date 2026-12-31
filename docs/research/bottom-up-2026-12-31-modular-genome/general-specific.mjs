import {createOutcomePredictor} from './outcome-predictor.mjs';
export const GENERAL_SPECIFIC_RULES=Object.freeze({priorMass:3});
// A general prior learned from other appearances, not transferred knowledge,
// supplied semantic classes, or reward. Reuse the exact private outcome ledger.
// If no context exemplar exists, use the individual's general motor forecast.
export function createGeneralSpecificPredictor(actor,session,epoch,categories,attest){
 const labels=[...categories],core=createOutcomePredictor(actor,session,epoch,labels,attest);
 function predict(q){
  const base=core.predict(q);if(!base)return null;
  const specific=base.cueMotor, fallback=specific.count?specific:base.motor;
  if(!specific.count)return {...base,fallback:structuredClone(fallback),hierarchical:{...structuredClone(base.motor),specificCount:0,otherCount:base.motor.count,specificEvents:[],otherEvents:[...base.motor.events]}};
  const earlier=core.inspect().filter(r=>r.scene===q.scene&&r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence&&r.motor===q.motor);
  const distinct=rs=>[...new Map(rs.map(r=>[r.target,r])).values()];
  const context=distinct(earlier.filter(r=>r.cue===q.cue));
  const other=distinct(earlier.filter(r=>r.cue!==q.cue&&!context.some(c=>c.target===r.target)));
  const prior=labels.map(l=>(1+other.filter(r=>r.effect===l).length)/(labels.length+other.length)),mass=GENERAL_SPECIFIC_RULES.priorMass;
  const probabilities=labels.map((l,i)=>(context.filter(r=>r.effect===l).length+mass*prior[i])/(context.length+mass));
  return {...base,fallback:structuredClone(fallback),hierarchical:{probabilities,count:context.length+other.length,specificCount:context.length,otherCount:other.length,specificEvents:context.map(r=>r.event),otherEvents:other.map(r=>r.event)}};
 }
 return Object.freeze({predict,receive:core.receive,inspect:core.inspect,close:core.close});
}
