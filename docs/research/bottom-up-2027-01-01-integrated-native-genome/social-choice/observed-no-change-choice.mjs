// Observation of a specific unchanged source can inform an optional
// alternative, but never becomes firsthand negative evidence.
const keys=['actor','session','epoch','scene'],matches=(s,r)=>r&&keys.every(k=>s[k]===r[k]);
const motors=new Set(['grasp','pull','strike']),positive=r=>['custody-acquired','material-detached'].includes(r.effect);
const cue=o=>o?.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
const R=Object.freeze({reach:80,nearTie:1.5,maxAgeTicks:3600});
function bodyAllows(b,lifecycle){return lifecycle==='AWAKE'&&b&&!['urgent','unconscious','recovering','distressed'].includes(b.overall)&&!['dry mouth','thirsty','parched','desperate thirst'].includes(b.thirst)&&!['ravenous','faint with hunger'].includes(b.hunger)&&!['winded','exhausted'].includes(b.stamina)&&!['weary','exhausted'].includes(b.fatigue)&&!['sleepy','struggling to stay awake','groggy'].includes(b.sleepiness)&&b.sleep==='awake'&&b.energy!=='depleted'&&b.pain!=='severe'&&!['overheated','shivering'].includes(b.thermal)&&!b.thermal?.startsWith('dangerously');}
export function observedNoChangeChoice(scope,entry,observations,own,history,ownOnlyEligible){
 const no=reason=>({reason,authority:false});
 const {view:v,trace:tr,t,at,body,lifecycle}=entry??{};
 if(!scope||!v||scope.actor!==v.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||!Number.isSafeInteger(t)||!Number.isFinite(at)||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2||!Array.isArray(own)||!Array.isArray(history)||!Array.isArray(observations))return no('priority-or-scope');
 if(ownOnlyEligible!==false)return no('own-only-eligible-or-unknown');
 if(!bodyAllows(body,lifecycle))return no('body-veto');
 const base=tr.choices[0],a=base.action;
 if(!motors.has(a?.type)||!Number.isFinite(base.score))return no('not-motor');
 const ts=v.objects?.filter(o=>o.id===a.targetId)??[],o=ts[0],k=cue(o);
 if(ts.length!==1||o.scene!==scope.scene||o.motion!=='still'||!(o.count>0)||!k||Math.hypot(v.position.x-o.position.x,v.position.y-o.position.y)>R.reach||v.inventory.includes(o.id))return no('not-visible-available');
 const prior=own.filter(r=>matches(scope,r)&&r.at<at);
 if(prior.some(r=>r.cue===k&&r.motor===a.type&&positive(r)))return no('preserve-known-own-success');
 if(history.some(x=>x.actor===scope.actor&&x.epoch===scope.epoch&&x.t<t&&x.action?.targetId===o.id&&motors.has(x.action.type)))return no('previous-own-motor-target');
 const hs=observations.filter(h=>matches(scope,h)&&h.peer!==scope.actor&&h.source===o.id&&h.cue===k&&h.motor===a.type&&h.sourceCount===o.count&&h.sourcePosition?.x===o.position.x&&h.sourcePosition?.y===o.position.y&&h.effect==='no-visible-change'&&h.provenance==='observed-not-experienced'&&h.uncertain===true&&Number.isSafeInteger(h.t)&&h.t<t&&t-h.t<=R.maxAgeTicks&&Number.isFinite(h.at)&&h.at<at);
 if(!hs.length)return no('no-current-observed-no-change');
 // Require positive own experience with alternative on another source.
 // A distinct cue is necessary: same-cue reuse belongs to own-only logic.
 const alternatives=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score,type=c.action?.type;
  if(i===tr.sequence||i===tr.freeHand||!motors.has(type)||type===a.type||c.action.targetId!==o.id||!(gap>0&&gap<R.nearTie))continue;
  const evidence=prior.filter(r=>r.target!==o.id&&r.cue!==k&&r.motor===type&&positive(r));
  if(!evidence.length||prior.some(r=>r.cue===k&&r.motor===type&&r.effect==='observed-nondetachment'))continue;
  alternatives.push({index:i,gap,choice:structuredClone(c),evidence:structuredClone(evidence.at(-1))});
 }
 alternatives.sort((x,y)=>x.gap-y.gap||x.index-y.index);
 return alternatives.length?{reason:'eligible',authority:false,base:structuredClone(base),target:o.id,cue:k,hypothesis:structuredClone(hs.at(-1)),...alternatives[0]}:no('no-distinct-own-supported-alternative');
}
