// Candidate-only own earlier nourishment transfer for a same-source
// ordinary acquisition alternative. Does not label a source food or
// rank any new action. Host retains existing priority/admission protection.
import {tentativeBodyTransfer} from './tentative-body-transfer.mjs';
import {relevantNeeds} from './body-relevance.mjs';
import {bodyAllows,cue,distance} from './peer-cue.mjs';
export const ALTERNATIVE_SOURCE_RULES=Object.freeze({nearTie:1.5,reach:80});
const K=['actor','session','epoch','scene'],match=(s,x)=>x&&K.every(k=>s[k]===x[k]),motors=new Set(['pull','grasp','strike','inspect_object']),no=reason=>({reason,authority:false});
export function assessAlternativeSource(scope,entry,ownChains,attempts){
 const v=entry?.view,tr=entry?.trace,at=entry?.at;
 if(!scope||!v||v.actor!==scope.actor||v.epoch!==scope.epoch||v.scene!==scope.scene||!Number.isFinite(at)||!Number.isSafeInteger(entry.t)||!Array.isArray(ownChains)||!Array.isArray(attempts)||!Array.isArray(entry.records)||entry.actualMatch===false||entry.need&&entry.need!=='understanding'||entry.protected===true||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||!bodyAllows(entry.body,entry.lifecycle))return no('priority-scope-or-body');
 const needs=relevantNeeds(entry.body).filter(x=>['hunger','energy'].includes(x));if(!needs.length)return no('no-relevant-mild-need');
 const prior=ownChains.filter(r=>match(scope,r)&&Number.isFinite(r.recognizedAt)&&r.recognizedAt<at),known=[...new Set(prior.filter(r=>r.pain==='none'&&r.effect==='sustained'&&needs.some(k=>r[k]==='easing')).map(r=>r.sourceTarget))];
 if(known.length!==1)return no('not-one-proven-relevant-source');
 const base=tr.choices[0],a=base?.action;if(!motors.has(a?.type)||!Number.isFinite(base.score))return no('ordinary-base-not-local-contact');
 if(entry.records.some(r=>match(scope,r)&&r.at<at&&r.target===a.targetId&&r.kind==='change'&&r.verb===a.type))return no('preserve-known-useful-base');
 const objects=v.objects.filter(x=>x.id===a.targetId&&x.scene===v.scene&&x.motion==='still'&&x.count>0&&!v.inventory.includes(x.id)&&cue(x)&&distance(x.position,v.position)<=ALTERNATIVE_SOURCE_RULES.reach);
 if(objects.length!==1||prior.some(r=>r.sourceTarget===a.targetId))return no('not-current-unproven-local-source');
 const o=objects[0],options=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],b=c.action,gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||b.targetId!==o.id||!motors.has(b.type)||!(gap>0&&gap<ALTERNATIVE_SOURCE_RULES.nearTie)||attempts.some(x=>x.actor===scope.actor&&x.epoch===scope.epoch&&x.t<entry.t&&x.action?.targetId===o.id&&x.action.type===b.type))continue;
  const q={...scope,at,sourceTarget:o.id,sourceCue:cue(o),secondMotor:'sample',needs,acquireMotors:[b.type]},z=tentativeBodyTransfer(prior,q);
  if(z.supportedMotors.includes(b.type))options.push({index:i,choice:c,base,gap,source:o.id,sourceCue:cue(o),priorKnownSource:known[0],needs,evidence:z.evidence});
 }
 if(!options.length)return no('no-supported-existing-same-source-near-tie');
 const x=options[0];return {reason:'eligible-private-alternative-source-inquiry',authority:false,...structuredClone(x)};
}
