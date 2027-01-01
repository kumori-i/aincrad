// Novel tentative peer association may support an existing optional action.
// It never creates an action, changes its cost, imports peer truth, or
// overwrites a firsthand skill. The host must evaluate all own-only ranks
// first, then separately verify actual paid physical outcome.
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),keys=['actor','session','epoch','scene'];
const match=(s,r)=>r&&keys.every(k=>r[k]===s[k]);
const cue=o=>o?.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
const motors=new Set(['grasp','pull','strike']);
const positive=r=>['custody-acquired','material-detached'].includes(r.effect);
export const OBSERVED_CUSTODY_CHOICE_RULES=Object.freeze({reach:80,nearTie:1.5,maxAgeTicks:3600});
const R=OBSERVED_CUSTODY_CHOICE_RULES;
function bodyAllows(b,lifecycle){return lifecycle==='AWAKE'&&b&&!['urgent','unconscious','recovering','distressed'].includes(b.overall)&&!['dry mouth','thirsty','parched','desperate thirst'].includes(b.thirst)&&!['ravenous','faint with hunger'].includes(b.hunger)&&!['winded','exhausted'].includes(b.stamina)&&!['weary','exhausted'].includes(b.fatigue)&&!['sleepy','struggling to stay awake','groggy'].includes(b.sleepiness)&&b.sleep==='awake'&&b.energy!=='depleted'&&b.pain!=='severe'&&!['overheated','shivering'].includes(b.thermal)&&!b.thermal?.startsWith('dangerously');}
export function observedCustodyChoice(scope,entry,observations,own,history,ownOnlyEligible){
 const no=(reason)=>({reason,authority:false});
 const {view:v,trace:tr,t,at,body,lifecycle}=entry??{};
 if(!scope||!v||scope.actor!==v.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||!Number.isSafeInteger(t)||!Number.isFinite(at)||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2||!Array.isArray(own)||!Array.isArray(history)||!Array.isArray(observations))return no('priority-or-scope');
 if(ownOnlyEligible!==false)return no('own-only-eligible-or-unknown');
 if(!bodyAllows(body,lifecycle))return no('body-veto');
 const base=tr.choices[0],a=base.action;if(!['inspect_object',...motors].includes(a?.type)||!Number.isFinite(base.score))return no('not-motor-or-inquiry');
 const candidates=v.objects?.filter(o=>o.id===a.targetId)??[],object=candidates[0],k=cue(object);
 if(candidates.length!==1||object.scene!==scope.scene||object.motion!=='still'||!(object.count>0)||!k||Math.hypot(v.position.x-object.position.x,v.position.y-object.position.y)>R.reach||v.inventory.includes(object.id))return no('not-visible-available');
 const earlier=own.filter(r=>match(scope,r)&&Number.isFinite(r.at)&&r.at<at);
 // Existing own positive evidence cannot be credited to observation.
 if(earlier.some(r=>r.cue===k&&positive(r)))return no('already-own-positive-cue');
 if(history.some(d=>d.actor===scope.actor&&d.epoch===scope.epoch&&d.t<t&&d.action?.targetId===object.id&&motors.has(d.action.type)))return no('previous-own-motor-target');
 const hs=observations.filter(h=>match(scope,h)&&h.peer!==scope.actor&&h.source!==object.id&&h.cue===k&&h.effect==='custody-observed'&&h.provenance==='observed-not-experienced'&&h.uncertain===true&&motors.has(h.motor)&&Number.isSafeInteger(h.t)&&h.t<t&&t-h.t<=R.maxAgeTicks&&Number.isFinite(h.at)&&h.at<at);
 if(!hs.length)return no('no-prior-distinct-observed-cue');
 const labels=[...new Set(hs.map(h=>h.motor))];if(labels.length!==1)return no('contradictory-observed-motion');
 const label=labels[0];
 if(a.type===label)return no('already-native-choice');
 if(earlier.some(r=>r.cue===k&&r.motor===label&&r.effect==='observed-nondetachment'))return no('prior-own-counterevidence');
 const opts=tr.choices.flatMap((c,index)=>{const gap=base.score-c.score;return index>0&&index!==tr.sequence&&index!==tr.freeHand&&c.action?.targetId===object.id&&c.action.type===label&&gap>0&&gap<R.nearTie?[{index,gap,choice:structuredClone(c)}]:[];}).sort((x,y)=>x.gap-y.gap||x.index-y.index);
 if(!opts.length)return no('no-native-near-tie');
 return {reason:'eligible',authority:false,...opts[0],base:structuredClone(base),hypothesis:structuredClone(hs.at(-1)),cue:k,target:object.id,priorOwnCount:earlier.length};
}
