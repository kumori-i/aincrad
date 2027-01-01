// Compare two familiar, currently available held appearances by the
// actor's own earlier observed bodily consequences, conditioned on its
// CURRENT sensed mild need. Never infer absence of relief is harm or
// label an object as food; no action authority, no invented option.
const keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,same=(s,r)=>r&&keys.every(k=>r[k]===s[k]),motors=new Set(['inspect_object','grasp','pull','strike']);
const cue=o=>o?.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
const positive=r=>['material-detached','custody-acquired'].includes(r.effect);
export const NEED_MATCHED_SAMPLE_RULES=Object.freeze({nearTie:1.5,minDistinctSources:2});
const R=NEED_MATCHED_SAMPLE_RULES;
function bodyAllows(b,lifecycle){return lifecycle==='AWAKE'&&b&&!['urgent','unconscious','recovering','distressed'].includes(b.overall)&&!['dry mouth','thirsty','parched','desperate thirst'].includes(b.thirst)&&!['ravenous','faint with hunger'].includes(b.hunger)&&!['winded','exhausted'].includes(b.stamina)&&!['weary','exhausted'].includes(b.fatigue)&&!['sleepy','struggling to stay awake','groggy'].includes(b.sleepiness)&&b.sleep==='awake'&&b.energy!=='depleted'&&b.pain!=='severe'&&!['overheated','shivering'].includes(b.thermal)&&!b.thermal?.startsWith('dangerously');}
const mild=b=>['hunger','energy','thirst'].filter(k=>({hunger:['peckish','hungry'],energy:['waning','low'],thirst:['dry mouth','thirsty']})[k].includes(b[k]));
const distinct=rs=>new Set(rs.map(r=>r.sourceTarget)).size;
export function needMatchedHeldSample(scope,entry,chains,ownOutcomes,ownOnlyEligible){
 const no=reason=>({reason,authority:false});
 const {view:v,trace:tr,t,at,body,lifecycle}=entry??{};
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||!v||scope.actor!==v.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||!Number.isSafeInteger(t)||!Number.isFinite(at)||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2||!Array.isArray(chains)||!Array.isArray(ownOutcomes))return no('priority-or-scope');
 if(ownOnlyEligible!==false)return no('own-only-eligible-or-unknown');
 if(!bodyAllows(body,lifecycle))return no('body-veto');
 const needs=mild(body);if(!needs.length)return no('no-present-mild-need');
 const base=tr.choices[0],a=base.action;if(!motors.has(a?.type)||!Number.isFinite(base.score))return no('not-optional-contact');
 const held=id=>{const os=v.objects?.filter(o=>o.id===id&&o.scene===scope.scene)??[],o=os[0];return os.length===1&&v.inventory.includes(id)&&cue(o)?o:null;};
 const incumbent=held(a.targetId),k0=cue(incumbent);if(!incumbent)return no('incumbent-not-held-visible');
 const prior=chains.filter(r=>same(scope,r)&&Number.isFinite(r.recognizedAt)&&r.recognizedAt<at&&str(r.sourceTarget)&&str(r.outputTarget)&&str(r.outputCue)&&str(r.ingestionId)&&['sustained','water relief','discomfort','no noticeable change'].includes(r.effect));
 const actualPrior=ownOutcomes.filter(r=>same(scope,r)&&r.at<at);
 if(actualPrior.some(r=>r.cue===k0&&r.motor===a.type&&positive(r)))return no('preserve-known-physical-base');
 const baseRows=prior.filter(r=>r.outputCue===k0),adverse=rs=>rs.some(r=>r.effect==='discomfort'||r.pain!=='none');
 if(adverse(baseRows))return no('base-adverse-uncertain');
 if(baseRows.some(r=>needs.some(n=>r[n]==='easing')))return no('base-relevant-relief');
 // Merely unknown base is insufficient. Earlier ACTUAL relief in a
 // currently inactive dimension supports familiarity, not negative value.
 const inactive=['hunger','thirst','energy'].filter(k=>!needs.includes(k));
 const other=baseRows.filter(r=>inactive.some(k=>r[k]==='easing')&&r.pain==='none');
 if(distinct(other)<R.minDistinctSources)return no('insufficient-distinct-other-relief');
 const options=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],b=c.action,gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||b?.type!=='sample'||b.targetId===a.targetId||!(gap>0&&gap<R.nearTie))continue;
  const o=held(b.targetId),k=cue(o);if(!o||k===k0)continue;
  const rows=prior.filter(r=>r.outputCue===k);if(adverse(rows))continue;
  // Support every current mild need actually addressed by earlier feedback.
  // Never score a hidden nutrient value or missing channel as a penalty.
  const support=needs.map(need=>({need,rows:rows.filter(r=>r[need]==='easing'&&r.pain==='none')})).filter(x=>distinct(x.rows)>=R.minDistinctSources);
  if(!support.length)continue;
  options.push({index:i,gap,choice:structuredClone(c),cue:k,target:o.id,support:structuredClone(support)});
 }
 options.sort((x,y)=>y.support.length-x.support.length||x.gap-y.gap||x.index-y.index);
 return options.length?{reason:'eligible',authority:false,base:structuredClone(base),baseCue:k0,needs,otherRelief:structuredClone(other),...options[0]}:no('no-near-need-supported-held-sample');
}
