import {createConsolidatingPredictor} from './consolidating-predictor.mjs';
export const ARCHIVE_RELIABILITY_RULES=Object.freeze({calibrationLimit:64,recentDistinct:8,minimumTargets:2,logRatioCap:4});
export function createReliableConsolidation(actor,session,epoch,categories,attest){
 const labels=[...categories],core=createConsolidatingPredictor(actor,session,epoch,labels,attest);let calibration=[],closed=false;
 function predict(q){
  if(closed)return null;const p=core.predict(q);if(!p)return null;
  const history=[...new Map(calibration.filter(r=>r.scene===q.scene&&r.cue===q.cue&&r.motor===q.motor&&r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence).map(r=>[r.target,r])).values()].sort((a,b)=>a.sequence-b.sequence).slice(-ARCHIVE_RELIABILITY_RULES.recentDistinct);
  const ratio=history.reduce((s,r)=>s+r.ratio,0),weight=p.consolidated.archiveEvidence.length&&history.length>=ARCHIVE_RELIABILITY_RULES.minimumTargets&&ratio>0?1-Math.exp(-Math.min(ratio,ARCHIVE_RELIABILITY_RULES.logRatioCap)):0;
  const probabilities=p.baseline.hierarchical.probabilities.map((v,i)=>(1-weight)*v+weight*p.consolidated.probabilities[i]);
  return {...p,reliable:{probabilities,weight,ratio,events:history.map(r=>r.event)}};
 }
 function receive(c){
  if(closed)return null;const r=attest(actor,c);const p=r?core.predict({...r,at:r.startedAt}):null,accepted=core.receive(c);
  if(!accepted)return null;
  if(p?.consolidated.archiveEvidence.length){const k=labels.indexOf(accepted.effect),b=p.baseline.hierarchical.probabilities[k],z=p.consolidated.probabilities[k];if(b>0&&z>0){calibration.push({target:r.target,cue:r.cue,motor:r.motor,scene:r.scene,at:r.at,sequence:r.sequence,event:r.event,ratio:Math.log(z/b)});if(calibration.length>ARCHIVE_RELIABILITY_RULES.calibrationLimit)calibration.shift();}}
  return accepted;
 }
 return Object.freeze({predict,receive,inspect:core.inspect,inspectArchive:core.inspectArchive,stats:core.stats,inspectCalibration:()=>structuredClone(calibration),close(){closed=true;core.close();calibration=[];}});
}
