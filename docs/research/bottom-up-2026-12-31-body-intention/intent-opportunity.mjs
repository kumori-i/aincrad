import {bodyAllows,cue} from './peer-cue.mjs';
import {appraiseIntention,INTENTION_RULES} from './body-intention.mjs';
const contact=new Set(['inspect_object','strike','pull','grasp']),positive=r=>['material-detached','custody-acquired'].includes(r.effect);
export function intentOpportunity(entry,scope,memory,own,history,intent){
 const {trace:tr,view:v,body,lifecycle,at,t}=entry;
 if(!intent||!tr?.choices?.length||!bodyAllows(body,lifecycle)||tr.selected!==0||tr.sequence===0||tr.freeHand===0)return {reason:'priority-or-no-intention'};
 const base=tr.choices[0],a=base.action;
 if(!contact.has(a.type)||a.targetId===intent.outputTarget)return {reason:'no-unrelated-contact'};
 const target=v.objects.find(o=>o.id===a.targetId);
 if(!target||target.scene!==v.scene||!cue(target))return {reason:'incumbent-not-visible'};
 if(own.some(r=>r.actor===v.actor&&r.session===scope.session&&r.epoch===v.epoch&&r.scene===v.scene&&r.at<at&&r.cue===cue(target)&&r.motor===a.type&&positive(r)))return {reason:'preserve-known-success'};
 const paths=appraiseIntention(intent,scope,v,body,at,memory,history);
 const options=tr.choices.flatMap((c,index)=>{
  const gap=base.score-c.score;
  if(index===0||index===tr.sequence||index===tr.freeHand||!(gap>0&&gap<INTENTION_RULES.nearTie)||c.action.targetId!==intent.outputTarget||c.action.type!=='sample')return [];
  const path=paths.find(p=>p.motor===c.action.type);return path?[{reason:'eligible',index,gap,choice:structuredClone(c),assessment:path.assessment,intent:structuredClone(intent)}]:[];
 });
 return options.sort((a,b)=>a.gap-b.gap||a.index-b.index)[0]??{reason:'no-feasible-intention'};
}
