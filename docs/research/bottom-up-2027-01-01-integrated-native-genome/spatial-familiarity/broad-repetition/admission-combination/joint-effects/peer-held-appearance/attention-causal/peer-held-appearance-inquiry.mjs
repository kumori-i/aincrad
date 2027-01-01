// A newly observed peer-held appearance is only a tentative cue for
// voluntary inspection of a different current visible unfamiliar object.
// No source, peer action, nutrition or reward is inferred.
import {bodyAllows,cue,distance} from './peer-cue.mjs';
export const PEER_HELD_INQUIRY_RULES=Object.freeze({nearTie:1.5,reach:80,maxAgeTicks:3600});
const R=PEER_HELD_INQUIRY_RULES,K=['actor','session','epoch','scene'],match=(s,x)=>x&&K.every(k=>x[k]===s[k]),positive=x=>['material-detached','custody-acquired'].includes(x.effect),motors=new Set(['inspect_object','strike','pull','grasp','catch']),no=reason=>({reason,authority:false});
export function peerHeldAppearanceInquiry(scope,entry,observed,own,history,protectedRank){
 const {view:v,trace:tr,t,at,body,lifecycle}=entry??{};
 if(!scope||!v||scope.actor!==v.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||!Number.isSafeInteger(t)||!Number.isFinite(at)||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2||!Array.isArray(own)||!Array.isArray(history)||!Array.isArray(observed)||protectedRank!==false||!bodyAllows(body,lifecycle))return no('priority-or-scope');
 const base=tr.choices[0],a=base.action;if(!motors.has(a?.type)||!Number.isFinite(base.score))return no('not-optional-native-contact');
 const visible=id=>{const xs=v.objects.filter(o=>o.id===id),x=xs[0];return xs.length===1&&x.scene===v.scene&&x.motion==='still'&&x.count>0&&cue(x)&&distance(v.position,x.position)<=R.reach&&!v.inventory.includes(id)?x:null;};
 const incumbent=visible(a.targetId);if(!incumbent)return no('base-not-visible');
 const earlier=own.filter(r=>match(scope,r)&&Number.isFinite(r.at)&&r.at<at);
 if(earlier.some(r=>r.cue===cue(incumbent)&&r.motor===a.type&&positive(r)))return no('preserve-own-known-base');
 const hypotheses=observed.filter(h=>h?.observer===scope.actor&&h.session===scope.session&&h.epoch===scope.epoch&&h.scene===scope.scene&&h.peer!==scope.actor&&h.reason==='new-visible-peer-held-item'&&h.provenance==='observed-not-experienced'&&h.source===null&&h.motor===null&&h.uncertain===true&&h.authority===false&&Number.isSafeInteger(h.t)&&h.t<t&&t-h.t<=R.maxAgeTicks&&Number.isFinite(h.at)&&h.at<at&&!earlier.some(x=>x.cue===h.cue&&positive(x)));
 if(!hypotheses.length)return no('no-unknown-visible-peer-held-appearance');
 if(hypotheses.some(h=>h.cue===cue(incumbent)))return no('ordinary-already-investigates-cue');
 const opts=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score;if(i===tr.sequence||i===tr.freeHand||c.action?.type!=='inspect_object'||c.action.targetId===a.targetId||!(gap>0&&gap<R.nearTie))continue;
  const o=visible(c.action.targetId);if(!o||history.some(d=>d.actor===scope.actor&&d.epoch===scope.epoch&&d.t<t&&d.action?.targetId===o.id&&motors.has(d.action.type)))continue;
  const h=hypotheses.findLast(x=>x.cue===cue(o)&&x.target!==o.id);if(!h)continue;
  opts.push({index:i,gap,choice:structuredClone(c),object:o.id,cue:cue(o),hypothesis:structuredClone(h)});
 }
 opts.sort((a,b)=>a.gap-b.gap||a.index-b.index);
 return opts.length?{reason:'eligible',authority:false,base:structuredClone(base),...opts[0]}:no('no-novel-native-inspection');
}
