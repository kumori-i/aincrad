// Uncertain observed motor geometry, not inferred peer success or value.
// The existing same- or different-target optional held motor is merely
// a personally novel experiment on a visually matching material.
import {cue,bodyAllows} from './peer-cue.mjs';
const keys=['actor','session','epoch','scene'],same=(s,x)=>x&&keys.every(k=>s[k]===x[k]),motors=new Set(['inspect_object','pull','strike']),contact=new Set(['inspect_object','pull','strike','grasp']),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,no=reason=>({reason,authority:false});
export const RECOGNIZED_MANIPULATION_RULES=Object.freeze({nearTie:1.5,maxAgeTicks:3600});
export function observedRecognizedManipulationInquiry(scope,entry,witnesses,ownOutcomes,attempts){
 const {view:v,trace:tr,t,at,body,lifecycle}=entry??{};
 if(!scope||!v||v.actor!==scope.actor||v.epoch!==scope.epoch||v.scene!==scope.scene||!Number.isSafeInteger(t)||!Number.isFinite(at)||!bodyAllows(body,lifecycle)||tr?.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||!Array.isArray(witnesses)||!Array.isArray(ownOutcomes)||!Array.isArray(attempts))return no('priority-scope-or-body');
 const base=tr.choices[0];if(!contact.has(base?.action?.type)||!Number.isFinite(base.score))return no('not-optional-contact');
 const o=v.objects.find(x=>x.id===base.action.targetId&&x.scene===scope.scene),baseCue=cue(o),prior=ownOutcomes.filter(r=>same(scope,r)&&r.at<at);
 if(baseCue&&prior.some(r=>r.cue===baseCue&&r.motor===base.action.type&&['material-detached','custody-acquired'].includes(r.effect)))return no('preserve-known-base');
 const ws=witnesses.filter(w=>same(scope,w)&&w.peer!==scope.actor&&str(w.peer)&&str(w.target)&&str(w.cue)&&motors.has(w.motor)&&w.provenance==='recognized-visible-peer-gesture'&&w.uncertain===true&&w.strictBoundary===true&&Number.isSafeInteger(w.t)&&w.t<t&&t-w.t<=3600&&Number.isFinite(w.at)&&w.at<at&&Array.isArray(w.ownEvidenceEvents)&&w.ownEvidenceEvents.length>=2&&w.ownEvidenceEvents.every(e=>Number.isSafeInteger(e)&&e>0)&&new Set(w.ownEvidenceEvents).size===w.ownEvidenceEvents.length);
 if(!ws.length)return no('no-strict-recognized-peer-gesture');const options=[];
 for(const [index,c] of tr.choices.entries()){
  const act=c.action,gap=base.score-c.score;if(!index||index===tr.sequence||index===tr.freeHand||!motors.has(act?.type)||!v.inventory.includes(act.targetId)||!(gap>0&&gap<1.5))continue;
  const os=v.objects.filter(x=>x.id===act.targetId&&x.scene===scope.scene),o=os[0],k=cue(o);if(os.length!==1||!k)continue;
  if(attempts.some(x=>same(scope,x)&&x.t<t&&x.motor===act.type&&(x.target===o.id||x.cue===k||x.cue===null))||prior.some(x=>x.motor===act.type&&x.cue===k))continue;
  const w=ws.findLast(w=>w.motor===act.type&&w.target!==o.id&&w.cue===k);if(!w)continue;
  options.push({index,choice:structuredClone(c),base:structuredClone(base),source:o.id,cue:k,gap,witness:structuredClone(w)});
 }
 options.sort((a,b)=>a.gap-b.gap||a.index-b.index);
 return options.length?{reason:'eligible-private-recognized-peer-manipulation',authority:false,...options[0]}:no('no-novel-held-motor-near-tie');
}
