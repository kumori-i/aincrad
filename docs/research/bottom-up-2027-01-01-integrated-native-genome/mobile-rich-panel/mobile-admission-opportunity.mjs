// Motion-context extension of the existing personal admission memory.
// No species label, no task action, no reward or hidden physical result.
// This proposes a native optional alternative for inquiry only.
import {qualify,visible} from './native-admission-port.mjs';
import {cue} from './peer-cue.mjs';
const motion=new Set(['moving','still with slow breathing']);
export const MOBILE_ADMISSION_RULES=Object.freeze({nearTie:1.5});
export function mobileAdmissionOpportunity(entry,scope,mdl,attempts){
 const no=reason=>({reason,authority:false});
 if(!qualify(entry)||!scope||!mdl||!Array.isArray(attempts))return no('priority');
 const v=entry.view,tr=entry.trace,base=tr.choices[0],o=visible(entry,base?.action);
 if(!o||!motion.has(o.motion))return no('no-visible-mobile-signal');
 const k=cue(o);
 if(v.actor!==scope.actor||v.epoch!==scope.epoch||v.scene!==scope.scene)return no('scope');
 if(entry.records?.some(r=>r.actor===v.actor&&r.epoch===v.epoch&&r.kind==='change'&&r.cue===k&&r.verb===base.action.type&&r.at<entry.at))return no('preserve-own-success');
 if(attempts.some(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<entry.t&&d.action?.targetId===o.id&&d.action.type===base.action.type))return no('already-attempted-same-source');
 const q=motor=>({...scope,target:o.id,cue:k,motion:o.motion,motor,at:entry.at,sequence:Number.MAX_SAFE_INTEGER});
 const p=mdl.predict(q(base.action.type));
 if(!p?.defer)return no('no-two-distinct-refusals');
 const options=[];
 for(let index=1;index<tr.choices.length;index++){
   const c=tr.choices[index],act=c.action,gap=base.score-c.score;
   if(index===tr.sequence||index===tr.freeHand||act?.targetId!==o.id||act.type===base.action.type||!(gap>0&&gap<MOBILE_ADMISSION_RULES.nearTie)||!visible(entry,act))continue;
   const z=mdl.predict(q(act.type));if(z?.admitted>0)options.push({index,gap,choice:structuredClone(c),admission:z});
 }
 options.sort((a,b)=>b.admission.admitted-a.admission.admitted||a.gap-b.gap||a.index-b.index);
 return options.length?{reason:'eligible',authority:false,...options[0],base:structuredClone(base),baseAdmission:p,target:o.id,motion:o.motion,cue:k}:no('no-admitted-near-tie');
}
