// Portable, prior-only extra sensory conditioning. Host supplies an
// actually observed context vector, never world semantics or target
// rewards. The underlying existing predictor's memory bound and
// distinct other-source discipline stay unchanged.
import {createGeneralSpecificPredictor,GENERAL_SPECIFIC_RULES} from './general-specific.mjs';
const R=GENERAL_SPECIFIC_RULES,contextOk=x=>Array.isArray(x)&&x.length>0&&x.length<=8&&x.every(y=>typeof y==='number'&&Number.isFinite(y)||typeof y==='string'&&y.length>0&&y.length<=128||typeof y==='boolean'),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
export function createOwnContextConditionedPredictor(actor,session,epoch,categories,attest){
 const labels=[...categories],core=createGeneralSpecificPredictor(actor,session,epoch,labels,attest);
 function predict(q){
  const baseline=core.predict(q);if(!baseline)return null;
  const fallback={...baseline,hierarchyContext:{...structuredClone(baseline.hierarchical),contextCount:0,otherContextCount:0,otherCueCount:baseline.hierarchical.otherCount,contextEvents:[],otherContextEvents:[],otherCueEvents:[],conditioned:false}};
  if(!contextOk(q.context))return fallback;
  const prior=core.inspect().filter(r=>r.scene===q.scene&&r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence&&r.motor===q.motor);
  const distinct=rs=>[...new Map(rs.map(r=>[r.target,r])).values()];
  const exact=distinct(prior.filter(r=>r.cue===q.cue&&contextOk(r.context)&&same(r.context,q.context)));
  if(!exact.length)return fallback;
  const other=distinct(prior.filter(r=>r.cue===q.cue&&(!contextOk(r.context)||!same(r.context,q.context))&&!exact.some(e=>e.target===r.target)));
  const general=distinct(prior.filter(r=>r.cue!==q.cue&&!exact.some(e=>e.target===r.target)&&!other.some(e=>e.target===r.target)));
  const p0=labels.map(l=>(1+general.filter(r=>r.effect===l).length)/(labels.length+general.length)),mass=R.priorMass;
  const p1=labels.map((l,i)=>(other.filter(r=>r.effect===l).length+mass*p0[i])/(other.length+mass));
  const probabilities=labels.map((l,i)=>(exact.filter(r=>r.effect===l).length+mass*p1[i])/(exact.length+mass));
  return {...baseline,hierarchyContext:{probabilities,count:exact.length+other.length+general.length,contextCount:exact.length,otherContextCount:other.length,otherCueCount:general.length,contextEvents:exact.map(r=>r.event),otherContextEvents:other.map(r=>r.event),otherCueEvents:general.map(r=>r.event),conditioned:true}};
 }
 return Object.freeze({predict,receive:core.receive,inspect:core.inspect,close:core.close});
}
