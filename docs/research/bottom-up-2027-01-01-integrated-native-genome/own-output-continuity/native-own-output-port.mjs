// Observation only. Same local visual predicate as native perception; no
// hidden body/type/owner labels. The input object list is visible only.
import {cue} from './peer-cue.mjs';
export function continuitySample(scope,ids,{actor,epoch,scene,t,at,awake,visible,inventory}){
 if(actor!==scope.actor||epoch!==scope.epoch||scene!==scope.scene||!Array.isArray(ids)||new Set(ids).size!==ids.length||!Array.isArray(visible)||!Array.isArray(inventory))return null;
 const rows=ids.map(output=>{
  if(!awake)return {output,status:'unknown'};
  if(inventory.includes(output))return {output,status:'held'};
  const xs=visible.filter(o=>o.id===output&&o.scene===scene);
  if(xs.length!==1||!cue(xs[0])||!Number.isFinite(xs[0].position?.x)||!Number.isFinite(xs[0].position?.y))return {output,status:'unknown'};
  return {output,status:'visible',cue:cue(xs[0]),position:{x:xs[0].position.x,y:xs[0].position.y}};
 });
 return {...scope,t,at,awake,rows};
}
