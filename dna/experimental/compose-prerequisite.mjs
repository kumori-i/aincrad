// Composes two independent private learned memories into a tentative
// opportunity for preparation. It never supplies or dispatches an action.
export const STATE_PREREQUISITE_RULES=Object.freeze({maxOptions:512});
const str=x=>typeof x==='string'&&x.length>0&&x.length<=512,int=x=>Number.isSafeInteger(x)&&x>=0;
export function composeStatePrerequisites(scope,query,options,readiness,transition){
 const no=reason=>({reason,candidates:[],authority:false});
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!int(scope.epoch)||!query||
 !int(query.t)||!int(query.state)||!['target','cue','motor'].every(k=>str(query[k]))||!Array.isArray(options)||options.length>STATE_PREREQUISITE_RULES.maxOptions||
 typeof readiness?.predict!=='function'||typeof transition?.predict!=='function')return no('invalid');
 const q={...scope,t:query.t,target:query.target,cue:query.cue,motor:query.motor,context:String(query.state)};
 const initial=readiness.predict(q);
 if(initial?.tentative!==0||initial.contextGuaranteed!==false)return no('no-learned-blockage');
 const seen=new Set(),candidates=[];
 for(const o of options){
  if(!o||!int(o.index)||seen.has(o.index)||!['target','cue','motor'].every(k=>str(o[k]))||o.permitted!==true||o.target===query.source)continue;
  seen.add(o.index);
  const learned=transition.predict({...scope,t:query.t,target:o.target,cue:o.cue,motor:o.motor,before:query.state});
  const after=learned?.selected?.after;
  if(learned?.guaranteed!==false||!int(after)||after===query.state)continue;
  const future=readiness.predict({...q,context:String(after)});
  if(future?.tentative!==1||future.contextGuaranteed!==false)continue;
  candidates.push({index:o.index,target:o.target,motor:o.motor,after,transitionEvents:structuredClone(learned.selected.events),transitionTargets:learned.selected.targets,readinessMatched:future.matched.length});
 }
 return {reason:candidates.length?'tentative-preparation':'no-learned-preparation',candidates,authority:false};
}
