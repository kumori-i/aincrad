// Compare already feasible bodily-care alternatives with own experienced
// multidimensional consequences. No utility score, hidden categories,
// native source types, or choice of an unaffordable action.
import {expectOutputCue} from './output-cue-expectation.mjs';
import {relevantNeeds} from './body-relevance.mjs';
const str=x=>typeof x==='string'&&x.length>0;
const inScope=(r,q)=>r.actor===q.actor&&r.session===q.session&&r.epoch===q.epoch&&r.scene===q.scene&&Number.isFinite(r.recognizedAt)&&r.recognizedAt<q.at;
const err=reason=>({reason});
const concern=x=>x.effect==='discomfort'||['aching','hurting'].includes(x.pain);
const relaxed=b=>b?.overall==='settled'&&b.sleep==='awake'&&b.thermal==='comfortable'&&b.pain==='none'&&['content','peckish'].includes(b.hunger)&&['quenched','dry mouth'].includes(b.thirst)&&['waning','steady'].includes(b.energy)&&['empty','settled'].includes(b.digestion);
export function appraiseCareAlternatives({scope,scene,at,body,choices,selected,records,sequenceActive=false}={}){
 if(!scope||!str(scope.actor)||!str(scope.session)||!Number.isSafeInteger(scope.epoch)||!str(scene)||!Number.isFinite(at)||!Array.isArray(choices)||!Array.isArray(records)||selected!==0||sequenceActive||!relaxed(body))return err('priority-or-scope');
 const needs=relevantNeeds(body);if(!needs.length)return err('no-current-need');
 if(choices.length<2)return err('no-existing-alternative');
 const q={...scope,scene,at},seen=new Set(),evaluated=[];
 for(const [index,c] of choices.entries()){
  if(c?.feasible!==true||c?.action?.type!=='sample'||!str(c.sourceTarget)||!str(c.outputCue)||c.action.targetId!==c.outputTarget||!str(c.outputTarget)||seen.has(c.outputTarget))return err('invalid-candidate-menu');seen.add(c.outputTarget);
  const own=records.filter(r=>inScope(r,q)&&r.outputTarget===c.outputTarget&&r.sourceTarget===c.sourceTarget&&r.outputCue===c.outputCue);
  const support=needs.filter(n=>own.some(r=>r[n]==='easing'&&!concern(r)));
  const exactConcern=own.some(concern),experience=expectOutputCue({...q,sourceTarget:c.sourceTarget,outputTarget:c.outputTarget,outputCue:c.outputCue},records);
  if(!experience)return err('invalid-experience');
  evaluated.push({index,choice:structuredClone(c),support,exactConcern,experience});
 }
 const incumbent=evaluated[0];
 if(incumbent.exactConcern)return err('native-adverse-guard-mismatch');
 if(incumbent.experience.harmSources<2)return {reason:'insufficient-repeated-concern',evaluated};
 const viable=evaluated.slice(1).filter(x=>!x.exactConcern&&x.experience.harmSources===0&&incumbent.support.length>0&&incumbent.support.every(n=>x.support.includes(n)));
 if(!viable.length)return {reason:'no-equivalent-observed-relief-alternative',evaluated};
 return {reason:'eligible',index:viable[0].index,choice:viable[0].choice,evaluated,guaranteedSafe:false};
}
