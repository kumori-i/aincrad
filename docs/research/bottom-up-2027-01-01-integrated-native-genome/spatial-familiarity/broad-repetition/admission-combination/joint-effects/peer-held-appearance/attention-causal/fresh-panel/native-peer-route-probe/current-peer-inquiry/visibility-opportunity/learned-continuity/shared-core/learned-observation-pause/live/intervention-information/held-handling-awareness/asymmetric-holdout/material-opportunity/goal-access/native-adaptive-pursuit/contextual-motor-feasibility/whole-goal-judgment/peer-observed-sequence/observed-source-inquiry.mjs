// Native adapter to an observed-source hypothesis: invite only an already
// exposed optional information action on a distinct similar source. The
// observation supplied no motor, food value, or reason why peer held output.
import {bodyAllows,cue,distance} from './peer-cue.mjs';
export const SOURCE_INQUIRY_RULES=Object.freeze({nearTie:1.5,reach:80,maxAgeTicks:3600});
const R=SOURCE_INQUIRY_RULES,K=['actor','session','epoch','scene'],match=(s,x)=>x&&K.every(k=>x[k]===s[k]),positive=x=>['material-detached','custody-acquired'].includes(x.effect),motors=new Set(['inspect_object','strike','pull','grasp','catch']),no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function observedSourceInquiry(scope,entry,observations,own,history,protectedRank=false){
 const {view:v,trace:tr,t,at,body,lifecycle}=entry??{};
 if(!scope||!v||scope.actor!==v.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||!Number.isSafeInteger(t)||!Number.isFinite(at)||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2||![observations,own,history].every(Array.isArray)||protectedRank!==false||!bodyAllows(body,lifecycle))return no('priority-or-scope');
 const base=tr.choices[0],a=base.action;if(!motors.has(a?.type)||!Number.isFinite(base.score))return no('not-optional-native-contact');
 const visible=id=>{const xs=v.objects.filter(o=>o.id===id),x=xs[0];return xs.length===1&&x.scene===v.scene&&x.motion==='still'&&x.count>0&&cue(x)&&distance(v.position,x.position)<=R.reach&&!v.inventory.includes(id)?x:null;};
 const incumbent=visible(a.targetId);if(!incumbent)return no('base-not-visible');
 const earlier=own.filter(r=>match(scope,r)&&Number.isFinite(r.at)&&r.at<at);if(earlier.some(r=>r.cue===cue(incumbent)&&r.motor===a.type&&positive(r)))return no('preserve-own-known-base');
 const ws=observations.filter(h=>match(scope,h)&&h.peer!==scope.actor&&h.result?.reason==='tentative-visible-predecessor'&&h.result.uncertain===true&&h.result.authority===false&&h.t<t&&t-h.t<=R.maxAgeTicks&&h.at<at&&!earlier.some(x=>x.cue===h.result.cue&&positive(x)));
 if(!ws.length)return no('no-unlearned-visible-source-relation');
 if(ws.some(h=>h.result.cue===cue(incumbent)))return no('ordinary-already-investigates-source-cue');
 const options=[];for(let i=1;i<tr.choices.length;i++){const c=tr.choices[i],gap=base.score-c.score;if(i===tr.sequence||i===tr.freeHand||c.action?.type!=='inspect_object'||!(gap>0&&gap<R.nearTie)||c.action.targetId===a.targetId)continue;
  const target=visible(c.action.targetId);if(!target||history.some(d=>d.actor===scope.actor&&d.epoch===scope.epoch&&d.t<t&&d.action?.targetId===target.id&&motors.has(d.action.type)))continue;
  const w=ws.findLast(h=>h.result.source!==target.id&&h.result.cue===cue(target));if(w)options.push({index:i,gap,target:target.id,cue:cue(target),witness:w.t,source:w.result.source});
 }
 options.sort((a,b)=>a.gap-b.gap||a.index-b.index);
 return options.length?no('eligible-tentative-source-inquiry',{...options[0]}):no('no-distinct-native-source-inspection');
}
