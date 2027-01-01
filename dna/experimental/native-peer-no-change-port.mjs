// Separate private observation store. No action callback and no learned
// firsthand predictor mutation. Lifetime frame buffer is bounded.
import {recognizeVisibleNoChange,VISIBLE_NO_CHANGE_RULES as R} from './peer-visible-no-change.mjs';
const same=(s,f)=>f&&f.actor===s.actor&&f.epoch===s.epoch&&f.scene===s.scene;
export function createNativePeerNoChangePort(initial){
 if(!initial||!['actor','session'].every(k=>typeof initial[k]==='string')||!Number.isSafeInteger(initial.epoch))throw new TypeError('invalid scope');
 let scope=null,recent=[],records=[],seen=new Set(),closed=false;const counts={};
 const note=k=>counts[k]=(counts[k]??0)+1;
 function frame(f,queries,ownEpisodes){
  if(closed||f?.actor!==initial.actor||f.epoch!==initial.epoch||typeof f.scene!=='string'||!Number.isSafeInteger(f.t)){note('scope-rejected');return [];}
  if(!scope||f.scene!==scope.scene){scope={...initial,scene:f.scene};recent=[];records=[];seen.clear();}
  if(recent.at(-1)?.t>=f.t){note('nonmonotone');return [];}
  recent.push(structuredClone(f));if(recent.length>128)recent.shift();
  const observations=[];
  for(const q of queries){
   const id=JSON.stringify([q.peer,q.begin,q.t]);if(seen.has(id)){note('duplicate');continue;}
   seen.add(id);if(seen.size>128)seen.delete(seen.values().next().value);
   const window=recent.filter(x=>x.t>=q.begin&&x.t<=q.t),r=recognizeVisibleNoChange(scope,q,window,ownEpisodes);
   note(r.reason);observations.push({actor:f.actor,t:f.t,begin:q.begin,peer:q.peer,...r});
   if(r.reason==='visible-no-change'){records.push(structuredClone(r.record));if(records.length>R.limit)records.shift();}
  }
  return observations;
 }
 function query(q){
  if(closed||!scope||!same(scope,q)||q.session!==scope.session||typeof q.source!=='string'||typeof q.cue!=='string'||typeof q.motor!=='string'||!Number.isFinite(q.at))return {reason:'scope',records:[],authority:false};
  const rs=records.filter(r=>r.source===q.source&&r.cue===q.cue&&r.motor===q.motor&&r.at<q.at);
  return {reason:rs.length?'tentative-observed-no-change':'no-observation',records:structuredClone(rs),authority:false};
 }
 return Object.freeze({frame,query,inspect:()=>structuredClone(records),stats:()=>({counts:{...counts},retained:records.length,frames:recent.length}),close(){closed=true;recent=[];records=[];seen.clear();}});
}
