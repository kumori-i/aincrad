// Distinct energy signal can motivate search despite satiety. This is an
// evidence-only host adapter until a naturally qualifying matched choice.
import {cue,bodyAllows} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';import {deriveOwnNeedMismatch} from './own-need-mismatch.mjs';
export function energyCapacityContext(scope,m,b,lifecycle,history,seen,capacity){
 const no=reason=>({reason});
 if(!scope||!m?.view||m.view.actor!==scope.actor||m.view.epoch!==scope.epoch||m.view.scene!==scope.scene||!Number.isSafeInteger(m.t)||!Number.isFinite(m.at)||!Array.isArray(history)||!seen||!Number.isSafeInteger(capacity)||capacity<1)return no('invalid');
 if(!bodyAllows(b,lifecycle)||b.hunger==='hungry'||b.energy!=='low'||!relevantNeeds(b).includes('energy')||b.thirst!=='quenched'||b.pain!=='none')return no('energy-not-matched');
 if(m.view.inventory.length!==capacity||new Set(m.view.inventory).size!==capacity)return no('capacity-not-full');
 const base=m.trace.choices[m.trace.selected];if(m.trace.selected!==0||m.trace.selected===m.trace.sequence||m.trace.selected===m.trace.freeHand||base?.action?.type!=='strike'||!seen.has(base.action.targetId))return no('no-previously-inspected-optional-contact');
 const target=m.view.objects.find(o=>o.id===base.action.targetId&&o.scene===m.view.scene&&o.count>0&&o.motion==='still');
 if(!target||m.view.inventory.includes(target.id)||!cue(target))return no('no-visible-local-unknown');
 const prior=history.filter(r=>r.actor===scope.actor&&r.session===scope.session&&r.epoch===scope.epoch&&r.scene===scope.scene&&r.recognizedAt<m.at).slice(-64);
 if(prior.some(r=>r.outputCue===cue(target)||r.sourceCue===cue(target)))return no('already-experienced-source-or-output-cue');
 const held=[];for(const id of m.view.inventory){const o=m.view.objects.find(x=>x.id===id&&x.scene===scope.scene),c=cue(o);if(!c)return no('unknown-held-cue');held.push({id,cue:c});}
 const explicit=prior.map(r=>({...scope,target:r.outputTarget,cue:r.outputCue,event:r.recognitionEvent,at:r.recognizedAt,effects:{hunger:r.hunger,thirst:r.thirst,energy:r.energy},adverse:r.effect==='discomfort'||r.pain!=='none'}));
 const mismatch=deriveOwnNeedMismatch(scope,{...scope,at:m.at,needs:['energy'],protect:['hunger','energy'],held},explicit);
 if(mismatch.reason!=='tentative-current-need-mismatch')return no(mismatch.reason);
 const options=m.trace.choices.map((x,index)=>({index,...x})).filter(x=>x.index!==m.trace.freeHand&&x.index!==m.trace.sequence&&x.action.type==='release'&&mismatch.held.some(h=>h.id===x.action.targetId&&h.redundant));
 return options.length?{reason:'context',need:'energy',target:{id:target.id,cue:cue(target)},base,held:mismatch.held,options}:no('no-redundant-held-option');
}
