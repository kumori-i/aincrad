import {bodyAllows,cue,distance} from './peer-cue.mjs';
import {relevantNeeds} from './body-relevance.mjs';
const motors=new Set(['inspect_object','pull','grasp','strike']);
export function needInquiry(entry,scope,ownChains,attempts){
 const v=entry?.view,tr=entry?.trace,at=entry?.at,t=entry?.t,body=entry?.body;
 const no=reason=>({reason});
 if(!v||!scope||v.actor!==scope.actor||v.epoch!==scope.epoch||v.scene!==scope.scene||!Number.isFinite(at)||!Number.isSafeInteger(t)||!bodyAllows(body,entry.lifecycle)||entry.actualMatch===false||entry.need!=='understanding'||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0)return no('priority-or-scope');
 const needs=relevantNeeds(body);if(!needs.length)return no('no-current-need');
 const base=tr.choices?.[0];if(!base||!Number.isFinite(base.score))return no('menu');
 const target=action=>{if(!motors.has(action?.type)||!Array.isArray(v.inventory)||v.inventory.includes(action.targetId))return null;const xs=v.objects.filter(o=>o.id===action.targetId),o=xs[0];return xs.length===1&&o.scene===v.scene&&o.motion==='still'&&o.count>0&&cue(o)&&distance(o.position,v.position)<=80?o:null;};
 const incumbent=target(base.action);if(!incumbent)return no('incumbent-not-visible-stationary');
 const own=ownChains.filter(r=>r.actor===scope.actor&&r.session===scope.session&&r.epoch===scope.epoch&&r.scene===scope.scene&&Number.isFinite(r.recognizedAt)&&r.recognizedAt<at);
 const comparable=own.filter(r=>r.sourceCue===cue(incumbent));
 if(comparable.some(r=>needs.some(k=>r[k]!=='unchanged')||r.pain!=='none'||r.effect==='discomfort'))return no('mixed-or-relevant-evidence');
 const completed=comparable.filter(r=>needs.every(k=>r[k]==='unchanged')&&r.pain==='none');
 if(new Set(completed.map(r=>r.sourceTarget)).size<2)return no('insufficient-distinct-nonrelief');
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],act=c.action,gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||!(gap>0&&gap<1.5))continue;
  const o=target(act);if(!o||cue(o)===cue(incumbent)||own.some(r=>r.sourceCue===cue(o)))continue;
  if(attempts.some(d=>d.actor===scope.actor&&d.epoch===scope.epoch&&d.t<t&&d.action?.targetId===o.id&&d.action.type===act.type))continue;
  return {reason:'eligible',index:i,gap,choice:structuredClone(c),base:structuredClone(base),needs,incumbentCue:cue(incumbent),candidateCue:cue(o),prior:structuredClone(completed)};
 }
 return no('no-near-untested-alternative');
}
