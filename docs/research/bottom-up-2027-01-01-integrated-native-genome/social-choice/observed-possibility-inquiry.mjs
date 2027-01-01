// A witnessed but not personally confirmed physical possibility directs
// curiosity, not a prescribed motor or private peer outcome.
const R=Object.freeze({maxAgeTicks:3600,reach:80,nearTie:1.5});
const cue=o=>o?.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
const match=(s,x)=>x&&['actor','session','epoch','scene'].every(k=>x[k]===s[k]);
const positive=x=>['material-detached','custody-acquired'].includes(x.effect),contact=new Set(['inspect_object','grasp','pull','strike']);
function bodyAllows(b,lifecycle){return lifecycle==='AWAKE'&&b&&!['urgent','unconscious','recovering','distressed'].includes(b.overall)&&!['dry mouth','thirsty','parched','desperate thirst'].includes(b.thirst)&&!['ravenous','faint with hunger'].includes(b.hunger)&&!['winded','exhausted'].includes(b.stamina)&&!['weary','exhausted'].includes(b.fatigue)&&!['sleepy','struggling to stay awake','groggy'].includes(b.sleepiness)&&b.sleep==='awake'&&b.energy!=='depleted'&&b.pain!=='severe'&&!['overheated','shivering'].includes(b.thermal)&&!b.thermal?.startsWith('dangerously');}
export function observedPossibilityInquiry(scope,entry,observed,own,history,ownOnlyEligible){
 const no=reason=>({reason,authority:false});
 const {view:v,trace:tr,t,at,body,lifecycle}=entry??{};
 if(!scope||!v||scope.actor!==v.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||!Number.isSafeInteger(t)||!Number.isFinite(at)||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2||!Array.isArray(own)||!Array.isArray(history)||!Array.isArray(observed))return no('priority-or-scope');
 if(ownOnlyEligible!==false)return no('own-only-eligible-or-unknown');
 if(!bodyAllows(body,lifecycle))return no('body-veto');
 const base=tr.choices[0],a=base.action;if(!contact.has(a?.type)||!Number.isFinite(base.score))return no('not-optional-contact');
 const visible=id=>{const ts=v.objects?.filter(o=>o.id===id)??[],o=ts[0];return ts.length===1&&o.scene===scope.scene&&o.motion==='still'&&o.count>0&&cue(o)&&Math.hypot(v.position.x-o.position.x,v.position.y-o.position.y)<=R.reach&&!v.inventory.includes(id)?o:null;};
 const origin=visible(a.targetId);if(!origin)return no('base-not-visible');
 const earlier=own.filter(x=>match(scope,x)&&Number.isFinite(x.at)&&x.at<at);
 if(earlier.some(x=>x.cue===cue(origin)&&x.motor===a.type&&positive(x)))return no('preserve-known-base');
 const hs=observed.filter(h=>h?.observer===scope.actor&&h.peer!==scope.actor&&h.epoch===scope.epoch&&h.scene===scope.scene&&h.reason==='visible-custody-transition'&&h.effect==='custody-observed'&&h.provenance==='tentative-observation'&&h.motor===null&&Number.isSafeInteger(h.t)&&h.t<t&&t-h.t<=R.maxAgeTicks&&Number.isFinite(h.at)&&h.at<at&&!earlier.some(x=>x.cue===h.cue&&positive(x)));
 if(!hs.length)return no('no-unknown-observed-possibility');
 if(hs.some(h=>h.cue===cue(origin)))return no('native-already-investigating-possibility');
 const opts=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||c.action?.type!=='inspect_object'||c.action.targetId===a.targetId||!(gap>0&&gap<R.nearTie))continue;
  const o=visible(c.action.targetId);if(!o||history.some(d=>d.actor===scope.actor&&d.epoch===scope.epoch&&d.t<t&&d.action?.targetId===o.id&&contact.has(d.action.type)))continue;
  const h=hs.findLast(x=>x.cue===cue(o)&&x.source!==o.id);if(!h)continue;
  opts.push({index:i,gap,choice:structuredClone(c),target:o.id,cue:cue(o),hypothesis:structuredClone(h)});
 }
 opts.sort((x,y)=>x.gap-y.gap||x.index-y.index);
 return opts.length?{reason:'eligible',authority:false,base:structuredClone(base),...opts[0]}:no('no-native-novel-inspection');
}
