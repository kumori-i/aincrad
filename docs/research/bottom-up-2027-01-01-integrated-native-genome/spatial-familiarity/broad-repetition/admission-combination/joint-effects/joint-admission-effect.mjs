// A conservative bridge between independent own admission and own effect
// memory. No task reward or target label. Neither memory is overwritten.
// Only an existing optional native near tie can be reconsidered.
import {admissionOpportunity} from './admission-opportunity.mjs';
import {visible} from './native-admission-port.mjs';
import {cue} from './peer-cue.mjs';
const key=JSON.stringify,same=(x,y)=>key(x)===key(y),positive=new Set(['material-detached','custody-acquired']),K=['actor','session','epoch','scene'];
const no=reason=>({reason,authority:false});
export function jointAdmissionEffect(entry,s,model,attempts,records,attestOwn){
 if(!entry||!s||!model||!Array.isArray(attempts)||!Array.isArray(records)||typeof attestOwn!=='function')return no('invalid');
 const p=admissionOpportunity(entry,s,model,attempts);if(p.reason!=='eligible')return no('no-admission-rank');
 const tr=entry.trace,v=entry.view,target=p.base.action.targetId,o=visible(entry,p.base.action),k=cue(o);
 if(!o||o.motion!=='still'||!k)return no('no-current-own-cue');
 const query=motor=>({...s,target,cue:k,motion:'still',motor,at:entry.at,sequence:Number.MAX_SAFE_INTEGER});
 const summarize=motor=>{
  const relevant=records.filter(r=>K.every(x=>r[x]===s[x])&&r.cue===k&&r.motor===motor&&r.target!==target&&r.at<entry.at);
  const seen=new Set();for(const r of relevant){if(!Number.isSafeInteger(r.event)||!Number.isSafeInteger(r.sequence)||!(r.paid>0)||!Number.isFinite(r.at)||!Number.isFinite(r.startedAt)||r.startedAt>=r.at||seen.has(r.event)||!same(attestOwn(s,r),r))return null;seen.add(r.event);}
  const unique=new Set(relevant.map(r=>r.target));
  return {distinct:unique.size,allPositive:relevant.length>0&&relevant.every(r=>positive.has(r.effect)),allNegative:relevant.length>0&&relevant.every(r=>r.effect==='observed-nondetachment'),evidence:structuredClone(relevant)};
 };
 const prior=summarize(p.choice.action.type);
 if(!prior||prior.distinct<2||!prior.allNegative)return no('no-consistent-prior-nondetachment');
 const alternatives=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],act=c.action,gap=p.base.score-c.score;
  if(i===p.index||i===tr.sequence||i===tr.freeHand||act.targetId!==target||act.type===p.base.action.type||!(gap>0&&gap<1.5)||!visible(entry,act))continue;
  if(attempts.some(a=>a.actor===s.actor&&a.epoch===s.epoch&&a.t<entry.t&&a.action?.targetId===target&&a.action.type===act.type))continue;
  const admission=model.predict(query(act.type));if(!(admission?.admitted>0))continue;
  const effects=summarize(act.type);if(!effects||effects.distinct<2||!effects.allPositive)continue;
  alternatives.push({index:i,gap,choice:structuredClone(c),admission,effects});
 }
 alternatives.sort((a,b)=>b.effects.distinct-a.effects.distinct||b.choice.score-a.choice.score||a.index-b.index);
 if(!alternatives.length)return no('no-dominating-own-effect');
 const best=alternatives[0];
 return {reason:'eligible',authority:false,original:p,index:best.index,gap:best.gap,choice:best.choice,admission:best.admission,prior,alternativeEffects:best.effects};
}
