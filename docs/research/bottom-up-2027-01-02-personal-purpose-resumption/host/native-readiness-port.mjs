// Trusted research adapter: convert only the actual complete optional menu and
// own visible physical objects into opportunity observations. A missing action
// is not inferred from distant/hidden/held targets or other care branches.
const motors=Object.freeze(['grasp','pull','catch','strike','inspect_object']);
export const readinessCue=o=>JSON.stringify([o.appearance.shape,o.appearance.color,o.appearance.texture]);
export function ownMenuBatch(scope,m,reach){
 const v=m?.view;
 if(!v||v.actor!==scope.actor||v.epoch!==scope.epoch||v.scene!==scope.scene||
 !Number.isSafeInteger(m.t)||m.t<0||m.actualMatch!==true||m.need!=='understanding'||
 !Number.isFinite(v.position?.x)||!Number.isFinite(v.position?.y)||!Number.isFinite(reach)||reach<=0||!Array.isArray(v.inventory)||new Set(v.inventory).size!==v.inventory.length||
 !Array.isArray(v.objects)||!Array.isArray(m.trace?.choices))return null;
 const options=new Map();for(const c of m.trace.choices){const a=c.action;if(!a?.targetId||!motors.includes(a.type))continue;
  if(!options.has(a.targetId))options.set(a.targetId,new Set());options.get(a.targetId).add(a.type);}
 const held=new Set(v.inventory),rows=[];
 for(const o of v.objects){
  if(!o||typeof o.id!=='string'||o.scene!==v.scene||!o.appearance||!['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')||!Number.isFinite(o.position?.x)||!Number.isFinite(o.position?.y)||held.has(o.id)||o.motion!=='still'||Math.hypot(o.position.x-v.position.x,o.position.y-v.position.y)>reach)continue;
  const a=options.get(o.id);if(!a||(!a.has('inspect_object')&&!a.has('strike')))continue;
  for(const motor of motors)if([...a].some(x=>x!==motor))rows.push({target:o.id,cue:readinessCue(o),motor,available:a.has(motor)});
 }
 return rows.length?{...scope,t:m.t,context:String(v.inventory.length),rows}:null;
}
