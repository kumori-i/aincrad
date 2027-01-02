// Read-only research variant: *recognized* peer motor geometry provides
// a tentative cue for a possible experiment, not an observed ingestion,
// food meaning, bodily relief, or private peer action label. All prior
// actual own-only and safe optional native choice gates unchanged.
const keys=['actor','session','epoch','scene'],same=(s,r)=>r&&keys.every(k=>s[k]===r[k]),motors=new Set(['inspect_object','grasp','pull','strike']);
const cue=o=>o?.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
export const OBSERVED_SAMPLE_INQUIRY_RULES=Object.freeze({maxAgeTicks:3600,nearTie:1.5});
const R=OBSERVED_SAMPLE_INQUIRY_RULES,str=x=>typeof x==='string'&&x.length>0&&x.length<=512;
function bodyAllows(b,lifecycle){return lifecycle==='AWAKE'&&b&&!['urgent','unconscious','recovering','distressed'].includes(b.overall)&&!['dry mouth','thirsty','parched','desperate thirst'].includes(b.thirst)&&!['ravenous','faint with hunger'].includes(b.hunger)&&!['winded','exhausted'].includes(b.stamina)&&!['weary','exhausted'].includes(b.fatigue)&&!['sleepy','struggling to stay awake','groggy'].includes(b.sleepiness)&&b.sleep==='awake'&&b.energy!=='depleted'&&b.pain!=='severe'&&!['overheated','shivering'].includes(b.thermal)&&!b.thermal?.startsWith('dangerously');}
export function observedRecognizedGestureInquiry(scope,entry,witnesses,ownChains,ownSamples,ownOutcomes,ownOnlyEligible){
 const no=reason=>({reason,authority:false});
 const {view:v,trace:tr,t,at,body,lifecycle}=entry??{};
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||!v||scope.actor!==v.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||!Number.isSafeInteger(t)||!Number.isFinite(at)||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2||![witnesses,ownChains,ownSamples,ownOutcomes].every(Array.isArray))return no('priority-or-scope');
 if(ownOnlyEligible!==false)return no('own-only-eligible-or-unknown');
 if(!bodyAllows(body,lifecycle))return no('body-veto');
 const base=tr.choices[0],a=base.action;
 if(!motors.has(a?.type)||!Number.isFinite(base.score))return no('not-optional-contact');
 const baseObject=v.objects?.find(o=>o.id===a.targetId&&o.scene===scope.scene),baseCue=cue(baseObject);
 if(baseCue&&ownOutcomes.some(r=>same(scope,r)&&r.at<at&&r.cue===baseCue&&r.motor===a.type&&['custody-acquired','material-detached'].includes(r.effect)))return no('preserve-known-base');
 const ws=witnesses.filter(w=>same(scope,w)&&str(w.peer)&&w.peer!==scope.actor&&str(w.sourceTarget)&&str(w.sourceCue)&&Number.isSafeInteger(w.t)&&w.t<t&&t-w.t<=R.maxAgeTicks&&Number.isFinite(w.at)&&w.at<at&&w.provenance==='recognized-visible-peer-gesture'&&w.uncertain===true&&w.motor==='sample'&&Array.isArray(w.ownEvidenceEvents)&&w.ownEvidenceEvents.length>=2&&w.ownEvidenceEvents.every(e=>Number.isSafeInteger(e)&&e>0)&&new Set(w.ownEvidenceEvents).size===w.ownEvidenceEvents.length);
 if(!ws.length)return no('no-visible-prior-peer-sample');
 if(ownSamples.some(r=>same(scope,r)&&(!Number.isSafeInteger(r.t)||r.t<0||!str(r.target)||(r.cue!==null&&!str(r.cue)))))return no('unqualified-own-sample-history');
 const candidates=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||c.action?.type!=='sample'||!(gap>0&&gap<R.nearTie)||!v.inventory.includes(c.action.targetId))continue;
  const os=v.objects.filter(o=>o.id===c.action.targetId&&o.scene===scope.scene),o=os[0],k=cue(o);
  if(os.length!==1||!k)continue;
  if(ownChains.some(r=>same(scope,r)&&r.recognizedAt<at&&r.outputCue===k))continue;
  if(ownSamples.some(r=>same(scope,r)&&r.t<t&&(r.target===o.id||r.cue===k||r.cue===null)))continue;
  const w=ws.findLast(w=>w.sourceTarget!==o.id&&w.sourceCue===k);
  if(!w)continue;
  candidates.push({index:i,gap,choice:structuredClone(c),target:o.id,cue:k,observation:{actor:w.actor,session:w.session,epoch:w.epoch,scene:w.scene,peer:w.peer,sourceTarget:w.sourceTarget,sourceCue:w.sourceCue,t:w.t,at:w.at,provenance:w.provenance,uncertain:true,motor:w.motor,ownEvidenceEvents:[...w.ownEvidenceEvents]}});
 }
 candidates.sort((a,b)=>a.gap-b.gap||a.index-b.index);
 return candidates.length?{reason:'eligible',authority:false,base:structuredClone(base),...candidates[0]}:no('no-native-held-novel-sample');
}
