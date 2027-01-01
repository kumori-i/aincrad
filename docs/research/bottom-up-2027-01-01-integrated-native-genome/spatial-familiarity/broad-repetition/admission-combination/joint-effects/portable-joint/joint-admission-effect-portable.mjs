// Native admission/visible-object boundary; comparison itself is portable.
import {admissionOpportunity} from './admission-opportunity.mjs';
import {visible} from './native-admission-port.mjs';
import {cue} from './peer-cue.mjs';
import {compareOwnEvidence} from './own-evidence-dominance.mjs';
const positive=new Set(['material-detached','custody-acquired']),no=reason=>({reason,authority:false});
export function jointAdmissionEffectPortable(entry,s,model,attempts,records,attestOwn){
 if(!entry||!s||!model||!Array.isArray(attempts)||!Array.isArray(records)||typeof attestOwn!=='function')return no('invalid');
 const p=admissionOpportunity(entry,s,model,attempts);if(p.reason!=='eligible')return no('no-admission-rank');
 const tr=entry.trace,target=p.base.action.targetId,o=visible(entry,p.base.action),k=cue(o);
 if(!o||o.motion!=='still'||!k)return no('no-current-own-cue');
 const query=motor=>({...s,target,cue:k,motion:'still',at:entry.at,motor,sequence:Number.MAX_SAFE_INTEGER});
 const alternatives=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],act=c.action,gap=p.base.score-c.score;
  if(i===p.index||i===tr.sequence||i===tr.freeHand||act.targetId!==target||act.type===p.base.action.type||!(gap>0&&gap<1.5)||!visible(entry,act))continue;
  if(attempts.some(a=>a.actor===s.actor&&a.epoch===s.epoch&&a.t<entry.t&&a.action?.targetId===target&&a.action.type===act.type))continue;
  const admission=model.predict(query(act.type));if(!(admission?.admitted>0))continue;
  alternatives.push({index:i,motor:act.type,score:c.score,gap,choice:structuredClone(c),admission});
 }
 const z=compareOwnEvidence(s,{...s,target,cue:k,at:entry.at},p.choice.action.type,alternatives,records,(_,c)=>alternatives.find(x=>x===c)??null,attestOwn,e=>positive.has(e)?'observed-change':e==='observed-nondetachment'?'observed-no-change':'unknown');
 if(z.reason!=='eligible')return no(z.reason==='no-consistent-prior-no-change'?'no-consistent-prior-nondetachment':z.reason);
 const best=z.best.option;
 return {reason:'eligible',authority:false,original:p,index:best.index,gap:best.gap,choice:best.choice,admission:best.admission,prior:z.prior,alternativeEffects:z.best.effects};
}
