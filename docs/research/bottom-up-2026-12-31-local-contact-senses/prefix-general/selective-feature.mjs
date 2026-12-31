// Require independently earned predictive reliability before using a partial
// feature resemblance. The previous negative mixture is retained intact.
import {createFeaturePredictor,FEATURE_RULES} from './feature-predictor.mjs';
export const SELECTIVE_FEATURE_RULES=Object.freeze({minimumTargets:2,maxWeight:1,logWeightCap:4});
const distinct=rs=>[...new Map(rs.map(r=>[r.target,r])).values()];
export function createSelectiveFeaturePredictor(actor,session,epoch,categories,attest,keys,features){
 const core=createFeaturePredictor(actor,session,epoch,categories,attest,keys,features);
 const names=[...keys];
 function predict(q){
  const base=core.predict(q);if(!base)return null;
  const f=features(q.cue),records=core.inspect(),cal=core.inspectCalibration(),experts=[];
  for(const e of base.featureExperts){
   // Calibration receipts map back only to actual prior own visible cues.
   const eligible=distinct(cal.filter(r=>{
    if(r.scene!==q.scene||r.motor!==q.motor||r.target===q.target||r.at>=q.at||r.sequence>=q.sequence||!Object.hasOwn(r.relative,e.key))return false;
    const own=records.find(z=>z.event===r.event&&z.sequence===r.sequence&&z.target===r.target&&z.motor===r.motor&&z.scene===r.scene);
    return own&&features(own.cue)?.[e.key]===f[e.key];
   }));
   const logRatio=eligible.reduce((s,r)=>s+r.relative[e.key],0),supported=eligible.length>=SELECTIVE_FEATURE_RULES.minimumTargets&&logRatio>0;
   const weight=supported?Math.min(SELECTIVE_FEATURE_RULES.maxWeight,Math.exp(Math.min(logRatio,SELECTIVE_FEATURE_RULES.logWeightCap))/names.length):0;
   experts.push({key:e.key,value:f[e.key],calibrationEvents:eligible.map(r=>r.event),calibrationTargets:eligible.map(r=>r.target),logRatio,supported,weight,probabilities:e.probabilities});
  }
  const total=1+experts.reduce((s,e)=>s+e.weight,0);
  const featureSelective=base.hierarchical.probabilities.map((p,i)=>(p+experts.reduce((s,e)=>s+e.weight*e.probabilities[i],0))/total);
  return {...base,selectiveExperts:structuredClone(experts),featureSelective};
 }
 return Object.freeze({predict,receive:core.receive,inspect:core.inspect,inspectCalibration:core.inspectCalibration,close:core.close});
}
