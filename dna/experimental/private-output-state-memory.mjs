// Private, embodied transition association. A paid detachment may leave a
// visible loose result or add it to personal custody. Those are different
// physical consequences, not rewards. No named world material or action.
export const OUTPUT_STATE_RULES=Object.freeze({historyLimit:128,minDistinct:2});
const R=OUTPUT_STATE_RULES,K=['actor','session','epoch','scene'],same=(s,e)=>e&&K.every(k=>s[k]===e[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,f=Number.isFinite,time=x=>f(x)&&x>=0,scope=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function createPrivateOutputStateMemory(sx,attest){
 if(!scope(sx)||typeof attest!=='function')throw TypeError('private output state scope');
 const s=structuredClone(sx),records=[],seen=new Set();let closed=false;
 function receive(raw){
  if(closed)return no('closed');let e;try{e=attest(s,raw)}catch{return no('unattested')}
  if(!same(s,e)||!str(e.event)||!str(e.target)||!str(e.cue)||!str(e.motor)||!time(e.startedAt)||!time(e.endedAt)||e.endedAt<=e.startedAt||!f(e.paid)||e.paid<=0||e.paid>e.endedAt-e.startedAt+1e-6||!(e.detail===null||str(e.detail))||!['source-effect','custody-effect'].includes(e.kind))return no('unverified-paid-state');
  if(e.kind==='source-effect'&&(!['held','loose','unchanged'].includes(e.state)||(e.state==='unchanged'?(e.output!==null||e.outputCue!==null):(!str(e.output)||e.output===e.target||!str(e.outputCue)))))return no('unverified-source-state');
  if(e.kind==='custody-effect'&&(e.state!=='held'||e.output!==e.target||e.outputCue!==e.cue))return no('unverified-custody-state');
  if(seen.has(e.event)||records.length&&e.endedAt<records.at(-1).endedAt)return no('duplicate-or-stale');
  records.push(structuredClone(e));seen.add(e.event);if(records.length>R.historyLimit){const z=records.shift();seen.delete(z.event)}
  return no('retained-own-observed-state');
 }
 function sourceRead(q){
  if(closed||!same(s,q)||!str(q.target)||!str(q.cue)||!str(q.motor)||!(q.detail===null||str(q.detail))||!time(q.at))return no('invalid-query');
  const motor=records.filter(e=>e.kind==='source-effect'&&e.endedAt<q.at&&e.motor===q.motor);
  function summarize(chosen,level,supported){
   const targets=new Set(chosen.map(e=>e.target)),group=new Map();
   for(const e of chosen){if(!group.has(e.target))group.set(e.target,new Set());group.get(e.target).add(e.state)}
   const votes={held:0,loose:0,unchanged:0,ambiguous:0};for(const a of group.values()){if(a.size!==1)votes.ambiguous++;else votes[[...a][0]]++}
   const states=new Set(chosen.map(e=>e.state)),state=states.size===1?chosen[0].state:null;
   const positive=chosen.filter(e=>['held','loose'].includes(e.state)),posStates=new Set(positive.map(e=>e.state)),conditionalState=posStates.size===1?positive[0].state:null;
   return {level,supported,state,conditionalState,distinct:targets.size,positiveDistinct:new Set(positive.map(e=>e.target)).size,votes,events:chosen.map(e=>e.event),positiveEvents:positive.map(e=>e.event)};
  }
  const general=motor.filter(e=>e.target!==q.target),motorOnly=summarize(general,'motor-across-sensed-contexts',new Set(general.map(e=>e.target)).size>=R.minDistinct);
  const x=motor.filter(e=>e.cue===q.cue);
  // State can be abstracted even when the visible output appearance cannot.
  // Same identity with matching visible detail is episodic, not transfer.
  const exact=q.detail===null?[]:x.filter(e=>e.target===q.target&&e.detail===q.detail),similar=x.filter(e=>e.target!==q.target);
  const chosen=exact.length?exact:similar,targets=new Set(chosen.map(e=>e.target));
  if(!chosen.length)return no('insufficient-prior-source-state',{distinct:targets.size,motorOnly});
  const estimate=summarize(chosen,exact.length?'same-visible-source':targets.size>=R.minDistinct?'distinct-coarse-sources':'one-distinct-source',exact.length>0||targets.size>=R.minDistinct);
  // General motor-only is diagnostic, not a substitute for supported current
  // context in an action plan.
  return no('tentative-own-source-state',{...estimate,motorOnly,availability:'unknown'});

 }
 function custodyRead(q){
  if(closed||!same(s,q)||!str(q.cue)||!time(q.at))return no('invalid-query');
  const x=records.filter(e=>e.kind==='custody-effect'&&e.endedAt<q.at&&e.cue===q.cue);
  const byMotor=new Map();for(const r of x){if(!byMotor.has(r.motor))byMotor.set(r.motor,new Map());byMotor.get(r.motor).set(r.target,r)}
  const options=[...byMotor].map(([motor,rs])=>{const unchanged=records.filter(e=>e.kind==='source-effect'&&e.state==='unchanged'&&e.cue===q.cue&&e.motor===motor&&e.endedAt<q.at);return {motor,distinct:rs.size,targets:[...rs.keys()],events:[...rs.values()].map(r=>r.event),unchangedDistinct:new Set(unchanged.map(r=>r.target)).size,unchangedEvents:unchanged.map(r=>r.event)}}).filter(r=>r.distinct>=R.minDistinct).sort((a,b)=>b.distinct-a.distinct||a.motor.localeCompare(b.motor));
  return no(options.length?'tentative-own-custody-motors':'insufficient-prior-custody',{options,availability:'conditional-on-current-visible-admissibility'});
 }
 // Prior-only estimate of a physically observed material output, as
 // distinct from its conditional custody state or its body value. One
 // target contributes one averaged vote; repeated exact encounters have
 // bounded effective weight. Context estimates shrink to other contexts.
 // No ranking authority or independent-trial guarantee.
 function readMaterialProbability(q){
  if(closed||!same(s,q)||!str(q.target)||!str(q.cue)||!str(q.motor)||!(q.detail===null||str(q.detail))||!time(q.at))return no('invalid-query');
  const earlier=records.filter(e=>e.kind==='source-effect'&&e.endedAt<q.at&&e.motor===q.motor),other=earlier.filter(e=>e.target!==q.target);
  const cue=other.filter(e=>e.cue===q.cue),detail=q.detail===null?[]:cue.filter(e=>e.detail===q.detail),exact=q.detail===null?[]:earlier.filter(e=>e.target===q.target&&e.cue===q.cue&&e.detail===q.detail);
  const summarize=xs=>{const by=new Map();for(const e of xs){if(!by.has(e.target))by.set(e.target,[]);by.get(e.target).push(e.state==='unchanged'?0:1);}const vs=[...by.values()].map(x=>x.reduce((a,b)=>a+b,0)/x.length);return {n:vs.length,sum:vs.reduce((a,b)=>a+b,0),events:xs.map(e=>e.event)}};
  const blend=(s,prior,mass=3)=>(s.sum+mass*prior)/(s.n+mass),general=summarize(other),generalPrior=summarize(other.filter(e=>e.cue!==q.cue)),current=summarize(cue),otherDetail=summarize(cue.filter(e=>q.detail===null||e.detail!==q.detail)),matchingDetail=summarize(detail);
  const motorProbability=blend(general,.5,2),independentMotorPrior=blend(generalPrior,.5,2),cueProbability=blend(current,independentMotorPrior),detailPrior=blend(otherDetail,independentMotorPrior),detailProbability=q.detail!==null&&matchingDetail.n?blend(matchingDetail,detailPrior):cueProbability;
  const exactN=Math.min(3,exact.length),exactMean=exact.length?exact.filter(e=>e.state!=='unchanged').length/exact.length:0;
  const probability=(3*detailProbability+exactN*exactMean)/(3+exactN);
  return no('tentative-material-output-probability',{motorProbability,cueProbability,detailProbability,probability,general,current,matchingDetail,exact:{count:exact.length,effective:exactN,events:exact.map(e=>e.event)},meaning:'observed-material-output-not-task-success'});
 }
 return Object.freeze({receive,sourceRead,custodyRead,readMaterialProbability,inspect:()=>records.map(r=>structuredClone(r)),close(){closed=true;records.length=0;seen.clear()}});
}
