// Innate composition: a currently unmet bodily need, distinct firsthand
// evidence of a cue not meeting it, and learned state-transition/readiness
// evidence may justify one bounded preparatory option. No kind or food table.
import {cue,bodyAllows} from './peer-cue.mjs';
import {composeStatePrerequisites} from './compose-prerequisite.mjs';
const miss=r=>r.hunger==='unchanged'&&r.energy==='unchanged',relief=r=>r.hunger==='easing'||r.energy==='easing';
export function needCapacityContext(scope,m,b,lifecycle,history,seen,capacity){
 const no=reason=>({reason});
 if(!scope||!m?.view||m.view.actor!==scope.actor||m.view.epoch!==scope.epoch||m.view.scene!==scope.scene||!Number.isSafeInteger(m.t)||!Number.isFinite(m.at)||!Array.isArray(history)||!seen||!Number.isSafeInteger(capacity)||capacity<1)return no('invalid');
 if(!bodyAllows(b,lifecycle)||b.hunger!=='hungry'||b.thirst!=='quenched'||b.pain!=='none')return no('body-not-matched');
 if(m.view.inventory.length!==capacity||new Set(m.view.inventory).size!==capacity)return no('capacity-not-full');
 const base=m.trace.choices[m.trace.selected];if(m.trace.selected!==0||m.trace.selected===m.trace.sequence||m.trace.selected===m.trace.freeHand||base?.action?.type!=='strike'||!seen.has(base.action.targetId))return no('no-previously-inspected-optional-contact');
 const target=m.view.objects.find(o=>o.id===base.action.targetId&&o.scene===m.view.scene&&o.count>0&&o.motion==='still');
 if(!target||m.view.inventory.includes(target.id)||!cue(target))return no('no-visible-local-unknown');
 const prior=history.filter(r=>r.actor===scope.actor&&r.session===scope.session&&r.epoch===scope.epoch&&r.scene===scope.scene&&r.recognizedAt<m.at).slice(-64);
 if(prior.some(r=>r.outputCue===cue(target)||r.sourceCue===cue(target)))return no('already-experienced-source-or-output-cue');
 // No broad value claim. The same material may relieve another need; never
 // remove all reserves or select release of an unresolved/unknown material.
 const held=[];for(const id of m.view.inventory){const o=m.view.objects.find(x=>x.id===id&&x.scene===scope.scene),c=cue(o);if(!c)return no('unknown-held-cue');const evidence=prior.filter(r=>r.outputCue===c),ids=new Set(evidence.filter(miss).map(r=>r.outputTarget));if(ids.size<2||evidence.some(relief))return no('not-confirmed-need-mismatch');held.push({id,cue:c,evidence:evidence.filter(miss).map(r=>({target:r.outputTarget,at:r.recognizedAt,recognitionEvent:r.recognitionEvent,effect:r.effect}))});}
 const options=m.trace.choices.map((x,index)=>({index,...x})).filter(x=>x.index!==m.trace.freeHand&&x.index!==m.trace.sequence&&x.action.type==='release'&&held.some(h=>h.id===x.action.targetId));if(!options.length)return no('no-release-option');
 // Keep only actual native offered releases whose cue has another retained
 // representative, so losing all reserves of a useful kind is excluded.
 const redundant=options.filter(x=>{const c=held.find(h=>h.id===x.action.targetId).cue;return held.filter(h=>h.cue===c).length>=2;});if(!redundant.length)return no('no-redundant-held-option');
 return {reason:'context',target:{id:target.id,cue:cue(target)},base,held,options:redundant};
}
export function deriveNeedCapacityPreparation(scope,m,context,readiness,transition){
 if(context?.reason!=='context')return {reason:'missing-context'};
 const target=context.target,options=context.options.map(o=>({index:o.index,target:o.action.targetId,cue:context.held.find(h=>h.id===o.action.targetId).cue,motor:o.action.type,permitted:true})),current=m.view.inventory.length,paths=[];
 for(const motor of ['grasp','pull','catch']){
  if(m.trace.choices.some(c=>c.action.type===motor&&c.action.targetId===target.id))continue;
  const p=composeStatePrerequisites(scope,{t:m.t,state:current,source:target.id,target:target.id,cue:target.cue,motor},options,readiness,transition);
  for(const x of p.candidates.filter(x=>x.after===current-1))paths.push({...x,openedMotor:motor});
 }
 if(!paths.length)return {reason:'no-learned-preparation'};
 const candidates=context.options.filter(o=>paths.some(p=>p.index===o.index)).sort((a,b)=>b.score-a.score||a.index-b.index),choice=candidates[0];
 return {reason:'eligible',index:choice.index,choice,base:context.base,target:context.target,held:context.held,paths:paths.filter(p=>p.index===choice.index),authority:false};
}
