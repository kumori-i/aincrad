import {createGeneralSpecificPredictor,GENERAL_SPECIFIC_RULES} from './general-specific.mjs';
import {PREDICTION_RULES} from './outcome-predictor.mjs';
export const CONSOLIDATION_RULES=Object.freeze({archiveLimit:128,recentLimit:PREDICTION_RULES.maxRecords,priorMass:GENERAL_SPECIFIC_RULES.priorMass});
const sameKey=r=>JSON.stringify([r.scene,r.target,r.cue,r.motor]);
const pack=r=>[r.scene,r.target,r.cue,r.motor,r.sequence,r.event,r.at,r.effect];
const unpack=([scene,target,cue,motor,sequence,event,at,effect])=>({scene,target,cue,motor,sequence,event,at,effect});
const distinct=rs=>[...new Map(rs.map(r=>[r.target,r])).values()];
export function createConsolidatingPredictor(actor,session,epoch,categories,attest){
 const labels=[...categories],recent=createGeneralSpecificPredictor(actor,session,epoch,labels,attest),archive=new Map();let evictions=0,overwrites=0,dropped=0,closed=false;
 function receive(c){
  if(closed)return null;const before=recent.inspect(),r=recent.receive(c);if(!r)return null;
  const key=sameKey(r);if(archive.delete(key))overwrites++;
  if(before.length===CONSOLIDATION_RULES.recentLimit){
   const e=before[0],k=sameKey(e);
   // A newer explicit record for the same sensory/motor/target supersedes it.
   if(!recent.inspect().some(x=>sameKey(x)===k)){
    if(archive.delete(k))overwrites++;
    archive.set(k,pack(e));evictions++;
    if(archive.size>CONSOLIDATION_RULES.archiveLimit){archive.delete(archive.keys().next().value);dropped++;}
   }
  }
  return r;
 }
 function predict(q){
  if(closed)return null;const baseline=recent.predict(q);if(!baseline)return null;
  const old=[...archive.values()].map(unpack),combined=[...old,...recent.inspect()].filter(r=>r.scene===q.scene&&r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence&&r.motor===q.motor).sort((a,b)=>a.sequence-b.sequence);
  const context=distinct(combined.filter(r=>r.cue===q.cue)),other=distinct(combined.filter(r=>r.cue!==q.cue&&!context.some(c=>c.target===r.target)));
  let probabilities;
  if(!context.length){const rs=distinct(combined);probabilities=labels.map(l=>(1+rs.filter(r=>r.effect===l).length)/(labels.length+rs.length));}
  else {const prior=labels.map(l=>(1+other.filter(r=>r.effect===l).length)/(labels.length+other.length)),mass=CONSOLIDATION_RULES.priorMass;probabilities=labels.map((l,i)=>(context.filter(r=>r.effect===l).length+mass*prior[i])/(context.length+mass));}
  return {baseline,consolidated:{probabilities,count:context.length+other.length,specificCount:context.length,otherCount:other.length,specificEvents:context.map(r=>r.event),otherEvents:other.map(r=>r.event),archiveEvidence:[...context,...other].filter(r=>old.some(x=>x.event===r.event)).map(r=>r.event)}};
 }
 return Object.freeze({receive,predict,inspect:recent.inspect,inspectArchive:()=>structuredClone([...archive.values()]),stats:()=>({recent:recent.inspect().length,archived:archive.size,evictions,overwrites,dropped}),close(){closed=true;recent.close();archive.clear();}});
}
