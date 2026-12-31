// Portable opt-in feature-level generalization. Own physical observations
// only. Each expert forecasts the same observed outcome categories. No
// learned task reward, pretrained labels, or hidden world identity.
import {createGeneralSpecificPredictor} from './general-specific.mjs';
export const FEATURE_RULES=Object.freeze({priorMass:3,calibrationLimit:64,maxFeatures:8,logWeightCap:4});
const clip=(x,c)=>Math.max(-c,Math.min(c,x));
export function createFeaturePredictor(actor,session,epoch,categories,attest,keys,features){
 if(!Array.isArray(keys)||keys.length<1||keys.length>FEATURE_RULES.maxFeatures||keys.some(k=>typeof k!=='string'||!k)||new Set(keys).size!==keys.length||typeof features!=='function')throw new TypeError('invalid feature adapter');
 const names=[...keys],labels=[...categories],core=createGeneralSpecificPredictor(actor,session,epoch,labels,attest);let calibration=[],closed=false;
 const unpack=cue=>{const f=features(cue);return f&&names.every(k=>typeof f[k]==='string'&&f[k].length)?f:null;};
 const distinct=rs=>[...new Map(rs.map(r=>[r.target,r])).values()];
 function predict(q){
  const base=core.predict(q);if(closed||!base)return null;
  const f=unpack(q.cue);if(!f)return null;
  const records=core.inspect().filter(r=>r.scene===q.scene&&r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence&&r.motor===q.motor&&unpack(r.cue));
  const experts=[],mass=FEATURE_RULES.priorMass,baseline=base.hierarchical.probabilities;
  for(const key of names){
   const matching=distinct(records.filter(r=>unpack(r.cue)[key]===f[key]));
   // The feature is useful only with at least one independent partially
   // matching appearance, not a duplicate vote for the exact cue.
   if(!matching.some(r=>r.cue!==q.cue))continue;
   const other=distinct(records.filter(r=>unpack(r.cue)[key]!==f[key]&&!matching.some(m=>m.target===r.target)));
   const prior=labels.map(l=>(1+other.filter(r=>r.effect===l).length)/(labels.length+other.length));
   const probabilities=labels.map((l,i)=>(matching.filter(r=>r.effect===l).length+mass*prior[i])/(matching.length+mass));
   // Relative predictive reliability learned on earlier observed outcomes,
   // by the same motor and context, using latest independent target evidence.
   // No scoring outcome of this query can affect its forecast.
   const history=distinct(calibration.filter(r=>r.scene===q.scene&&r.motor===q.motor&&r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence&&Object.hasOwn(r.relative,key)));
   const logRatio=history.reduce((s,r)=>s+r.relative[key],0);
   const priorWeight=1/names.length;
   experts.push({key,probabilities,events:matching.map(r=>r.event),otherEvents:other.map(r=>r.event),count:matching.length,partial:matching.filter(r=>r.cue!==q.cue).length,reliabilityEvents:history.map(r=>r.event),logRatio,weight:priorWeight*Math.exp(clip(logRatio,FEATURE_RULES.logWeightCap)),priorWeight});
  }
  const combine=field=>{const total=1+experts.reduce((s,e)=>s+e[field],0);return baseline.map((p,i)=>(p+experts.reduce((s,e)=>s+e[field]*e.probabilities[i],0))/total);};
  return {...base,featureExperts:structuredClone(experts),featureFixed:combine('priorWeight'),featureAdaptive:combine('weight')};
 }
 function receive(c){
  if(closed)return null;
  const r=attest(actor,c);if(!r||r.actor!==actor||r.session!==session||r.epoch!==epoch||!unpack(r.cue))return null;
  const earlier=predict({...r,at:r.startedAt});
  const accepted=core.receive(c);if(!accepted)return null;
  if(earlier){
   const index=labels.indexOf(r.effect),reference=earlier.hierarchical.probabilities[index];
   const relative=Object.fromEntries(earlier.featureExperts.map(e=>[e.key,Math.log(e.probabilities[index]/reference)]));
   calibration.push({actor,session,epoch,scene:r.scene,target:r.target,motor:r.motor,sequence:r.sequence,event:r.event,at:r.at,relative});
   if(calibration.length>FEATURE_RULES.calibrationLimit)calibration.shift();
  }
  return accepted;
 }
 return Object.freeze({predict,receive,inspect:core.inspect,inspectCalibration:()=>structuredClone(calibration),close(){closed=true;core.close();calibration=[];}});
}
