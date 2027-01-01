import {qualify,visible} from './native-admission-port.mjs';
import {cue} from './peer-cue.mjs';
export function admissionOpportunity(entry,scope,mdl,attempts){
 if(!qualify(entry))return {reason:'priority'};
 const v=entry.view,tr=entry.trace,base=tr.choices[0],o=visible(entry,base?.action);
 if(!o||o.motion!=='still')return {reason:'no-feasible-stationary-contact'};
 const k=cue(o);
 if(entry.records?.some(r=>r.actor===v.actor&&r.epoch===v.epoch&&r.kind==='change'&&r.cue===k&&r.verb===base.action.type&&r.at<entry.at))return {reason:'preserve-own-success'};
 if(attempts.some(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<entry.t&&d.action?.targetId===o.id&&d.action.type===base.action.type))return {reason:'already-attempted-same-source'};
 const q=motor=>({...scope,target:o.id,cue:k,motion:o.motion,motor,at:entry.at,sequence:Number.MAX_SAFE_INTEGER});
 const p=mdl.predict(q(base.action.type));if(!p?.defer)return {reason:'no-two-distinct-refusals'};
 const options=[];
 for(let index=1;index<tr.choices.length;index++){
  const c=tr.choices[index],act=c.action,gap=base.score-c.score;
  if(index===tr.sequence||index===tr.freeHand||act?.targetId!==o.id||act.type===base.action.type||!(gap>0&&gap<1.5)||!visible(entry,act))continue;
  const z=mdl.predict(q(act.type));if(z?.admitted>0)options.push({index,gap,choice:structuredClone(c),admission:z});
 }
 options.sort((a,b)=>b.admission.admitted-a.admission.admitted||a.gap-b.gap||a.index-b.index);
 return options.length?{reason:'eligible',...options[0],base:structuredClone(base),baseAdmission:p}: {reason:'no-admitted-near-tie'};
}
