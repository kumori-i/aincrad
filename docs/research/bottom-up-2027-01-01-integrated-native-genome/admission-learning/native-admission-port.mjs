import {createAdmissionMemory} from './admission-memory.mjs';
import {bodyAllows,cue,distance} from './peer-cue.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),token=x=>JSON.stringify(x?.token);
const contact=new Set(['inspect_object','strike','pull','grasp','catch']);
const isObjectAction=a=>contact.has(a?.type)&&typeof a.targetId==='string';
export function visible(entry,action){
 const v=entry?.view;if(!v||!isObjectAction(action)||!Array.isArray(v.inventory)||v.inventory.length>=4)return null;
 const objects=v.objects.filter(x=>x.id===action.targetId),o=objects[0];
 return objects.length===1&&o.scene===v.scene&&cue(o)&&typeof o.motion==='string'&&o.count>0&&distance(o.position,v.position)<=80&&!v.inventory.includes(o.id)?o:null;
}
export function qualify(entry,observing=false){
 const tr=entry?.trace;
 return tr&&entry.actualMatch!==false&&(!entry.need||entry.need==='understanding')&&bodyAllows(entry.body,entry.lifecycle)&&(observing?Number.isInteger(tr.selected)&&tr.selected>=0&&tr.selected<tr.choices.length&&tr.selected!==tr.sequence&&tr.selected!==tr.freeHand:tr.selected===0)&&tr.sequence!==0&&tr.freeHand!==0;
}
export function attestAdmission(scope,entry,rows){
 if(!qualify(entry,true))return null;
 const v=entry.view,actual=entry.actual??entry.trace.choices[0]?.action,o=visible(entry,actual);
 if(!o||v.actor!==scope.actor||v.epoch!==scope.epoch||v.scene!==scope.scene||!same(actual,entry.trace.choices[entry.trace.selected]?.action))return null;
 const request=rows.filter(x=>x.kind==='request'&&x.start?.scene===v.scene&&x.start.epoch===v.epoch&&x.start.at===entry.at&&same(x.start.position,v.position)&&x.token?.actor===scope.actor&&x.token.session===scope.session&&x.token.epoch===scope.epoch);
 if(request.length!==1)return null;const q=request[0],ds=rows.filter(x=>x.kind==='dispatch-return'&&token(x)===token(q));
 if(ds.length!==1)return null;const d=ds[0];
 if(d.threw!==false||d.recordSequence<=q.recordSequence)return null;
 let effect;
 if(d.admitted===true&&d.synchronousCompletion===false&&same(d.normalizedRequest,actual)&&d.result?.ok===true)effect='admitted';
 else if(d.admitted===false&&d.synchronousCompletion===true){
  const cs=rows.filter(x=>x.kind==='completion'&&token(x)===token(q)&&x.link==='exact-active-or-synchronous-request'&&same(x.request,actual));
  if(cs.length!==1)return null;const c=cs[0];
  if(c.recordSequence<=q.recordSequence||c.recordSequence>=d.recordSequence||c.result?.ok!==false||d.result?.ok!==false||d.result.eventId!==c.eventId||(c.result.durationSeconds??0)!==0||c.end?.at!==entry.at||c.end.scene!==v.scene||c.end.epoch!==v.epoch||!same(c.end.position,v.position))return null;
  effect='no-work-refused';
 }else return null;
 return {...scope,target:o.id,cue:cue(o),motion:o.motion,motor:actual.type,sequence:q.token.sequence,at:entry.at,effect};
}
export function createNativeAdmission(scope){
 let permit=null;
 const mdl=createAdmissionMemory(scope,(actor,x)=>actor===scope.actor&&x===permit?x:null);
 return Object.freeze({receive(entry,rows){const z=attestAdmission(scope,entry,rows);if(!z)return null;permit=z;try{return mdl.receive(z)}finally{permit=null}},predict:mdl.predict,inspect:mdl.inspect,stats:mdl.stats,close:mdl.close});
}
