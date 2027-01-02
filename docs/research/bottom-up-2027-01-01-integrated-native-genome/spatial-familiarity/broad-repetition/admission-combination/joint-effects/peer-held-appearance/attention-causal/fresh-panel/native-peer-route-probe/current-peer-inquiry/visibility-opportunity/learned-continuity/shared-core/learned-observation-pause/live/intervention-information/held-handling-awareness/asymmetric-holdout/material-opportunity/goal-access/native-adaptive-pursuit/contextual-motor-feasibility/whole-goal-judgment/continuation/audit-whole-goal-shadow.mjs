// Native prior-only assembly and comparison of conditional candidate
// prefixes to the same genuinely observed intermediate goal.
import a from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {createNativePlanExpectationPort} from './native-plan-expectation-port.mjs';
import {conditionalGoalContinuation} from './conditional-goal-continuation.mjs';
import {nativeWholeGoalChoice} from './native-whole-goal-choice.mjs';
import {NPC_RULES} from './source/src/config.js';
const d=JSON.parse(readFileSync(process.argv[2]));let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++},key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1;
eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const old=process.argv[4]?JSON.parse(readFileSync(process.argv[4])):null;
if(old){eq(d.site.ecologySeed,old.seed??old.site);for(const k of Object.keys(old.hashes)){const v=structuredClone(d[k]);if(k==='final')for(const n of v)delete n.discovery.changeMemory.worldId;if(['accessOffers','accessDecisions','accessSubstitutions'].includes(k))for(const r of v)for(const o of r.query.options){delete o.observedPlan;delete o.continuation;}if(k==='motorReceipts')for(const r of v)delete r.motor.observedPlan;eq(hash(v),old.hashes[k],'exact earlier native field '+k);}}
const captures=new Map(),payments=new Map(d.accessPayments.map(x=>[x.actor+'|'+x.payment.epoch+'|'+x.payment.event,x.payment])),receipts=new Map(d.motorReceipts.map(x=>[key(x.token),x.motor])),ports=new Map();
for(const {row} of d.rows)if(row.token){const k=key(row.token);if(!captures.has(k))captures.set(k,{});captures.get(k)[row.kind]=row;}
const port=s=>{const k=key(s);if(!ports.has(k))ports.set(k,createNativePlanExpectationPort(s));return ports.get(k);};
const sequence=[...d.planOffers.map((x,i)=>({phase:0,t:x.t,i,x})),...d.planAdmissions.map((x,i)=>({phase:1,t:x.t,i,x})),...d.motorReceipts.map((x,i)=>({phase:2,t:x.t,i,x}))].sort((a,b)=>a.t-b.t||a.phase-b.phase||a.i-b.i);
let offers=0,admissions=0,attested=0,yields=0,sensory=0,completeBase=0,completeAlt=0;const proof=[],optionProofs=[],admissionProofs=[],eligible=[],counts={},continuationKinds={},baseOutcomes=[];
function checkContinuation(q,o){const c=o.continuation;ok(c);eq(c.at,q.at);eq(c.start,o.action.target);eq(c.goal,q.options[0].action.target);ok(['same-endpoint','observed-base-suffix','known-graph-hypothesis','unknown'].includes(c.kind));inc(continuationKinds,c.kind);
 if(c.kind==='same-endpoint'){eq(c.goal,c.start);eq(c.waypoints,[]);}
 else if(c.kind==='unknown')eq(c.waypoints,null);
 else {ok(Array.isArray(c.waypoints)&&c.waypoints.length);eq(c.waypoints.at(-1).point,c.goal);for(const w of c.waypoints){if(w.observedAt===null)eq(w.terrain,null);else ok(w.observedAt<=q.at&&typeof w.terrain==='string');}
 if(c.kind==='observed-base-suffix'){const b=q.options[0].observedPlan.waypoints,index=b.findIndex(w=>key(w.point)===key(c.start));ok(index>=0);eq(c.waypoints,b.slice(index+1));}}
}
for(const e of sequence){const {x}=e;
 if(e.phase===0){
  const g=d.accessOffers.find(o=>o.t===x.t&&o.actor===x.actor),live=d.continuationOffers.find(o=>o.t===x.t&&o.actor===x.actor);ok(g&&live);const q=g.query,s={actor:x.actor,session:q.session,epoch:q.epoch,scene:q.scene},p=port(s),pred=q.options.map(o=>o.observedPlan?p.read(o.observedPlan):null);eq(pred,x.predictions,'prior-only live menu forecasts');
  q.options.forEach(o=>checkContinuation(q,o));const cmp=q.options.map(o=>conditionalGoalContinuation(o.observedPlan,o.continuation,c=>p.read(c)));eq(cmp,live.comparisons,'online shared-goal forecast');const proposal=nativeWholeGoalChoice(q,cmp,g.body,g.result,NPC_RULES.maxActionSeconds);inc(counts,proposal.reason);offers++;
  if(cmp[0].estimatedTotalPaidSeconds!==null)completeBase++;
  completeAlt+=cmp.slice(1).filter(o=>o.estimatedTotalPaidSeconds!==null).length;
  if(proposal.reason==='eligible-conditional-whole-goal-reassessment'){eligible.push({actor:x.actor,t:x.t,at:q.at,proposal,body:g.body,old:g.result,query:q,comparisons:cmp,privatePrior:p.inspect()});}
  optionProofs.push({actor:x.actor,t:x.t,at:q.at,goal:q.goal,anchor:q.anchor,body:g.body,query:q,comparisons:cmp,proposal,old:g.result});
  const actual=d.accessDecisions.find(o=>o.actor===x.actor&&o.t===x.t);
  if(actual&&cmp[0].estimatedTotalPaidSeconds!==null){
   const mr=d.motorReceipts.find(m=>m.actor===x.actor&&m.motor.startedAt===q.at&&key(m.motor.action)===key(actual.actual));
   if(mr){const payment=payments.get(x.actor+'|'+mr.motor.epoch+'|'+mr.motor.event);baseOutcomes.push({actor:x.actor,t:x.t,at:q.at,estimated:cmp[0].estimatedTotalPaidSeconds,actualPaid:payment?.paidSeconds??null,outcome:mr.motor.result,advanced:mr.motor.routeIndex,routeLength:mr.motor.path.length});}
  }
 } else if(e.phase===1){
  const w=x.witness,r=captures.get(key(x.token));ok(r?.request&&r['dispatch-return']);eq(w.actor,x.actor);eq(w.epoch,x.token.epoch);eq(w.scene,r.request.start.scene);eq(w.startedAt,r.request.start.at);eq(w.observedPlan.at,w.startedAt);eq(w.observedPlan.start,r.request.start.position);eq(w.action,r['dispatch-return'].normalizedRequest);eq(r['dispatch-return'].admitted,true);eq(w.observedPlan.waypoints.length,r['dispatch-return'].route.length);eq(w.observedPlan.waypoints.at(-1).point,r['dispatch-return'].route.endpoint);const s={actor:x.actor,session:x.token.session,epoch:x.token.epoch,scene:w.scene},p=port(s),z=p.read(w.observedPlan);eq(z,x.prediction,'live pre-funding prediction');const actual=receipts.get(key(x.token));if(actual)eq(w.observedPlan,actual.observedPlan);admissions++;admissionProofs.push({...x,begin:r.request,dispatch:r['dispatch-return'],laterEvent:actual?.event??null});
 }else{
  const m=x.motor,r=captures.get(key(x.token)),s={actor:x.actor,session:x.token.session,epoch:x.token.epoch,scene:m.scene},p=port(s),payment=payments.get(x.actor+'|'+m.epoch+'|'+m.event),z=p.record(r?.request,r?.['dispatch-return'],r?.completion,m,payment),live=d.planAccepted.find(g=>g.actor===x.actor&&g.event===m.event&&g.t===x.t);ok(live);eq(z,{reason:live.reason,authority:live.authority,...(live.yieldReason?{yieldReason:live.yieldReason,paidEffects:live.paidEffects,sensoryReason:live.sensoryReason,transitions:live.transitions}:{})});
  if(z.reason==='retained-current-private-physical-experience'){eq(z.yieldReason,'retained-paid-effects');eq(z.sensoryReason,'retained-contact-sensations');attested++;yields+=z.paidEffects;sensory+=z.transitions;}else eq(m.recovery,true,'nonrecovery should attest');
  proof.push({scope:s,motor:m,payment,begin:r?.request,dispatch:r?.['dispatch-return'],completion:r?.completion,result:z});
 }
}
eq(d.planOffers.length,offers);eq(d.continuationOffers.length,offers);eq(d.planAdmissions.length,admissions);eq(d.planAccepted.length,d.motorReceipts.length);eq(Object.fromEntries([...ports].map(([k,p])=>[k,p.inspect()])),d.planHistory,'exact individual memory at end');
const result={checks,seed:d.site.ecologySeed,exactEarlierFields:old?Object.keys(old.hashes).length:null,offers,admissions,attested,yields,sensory,completeBase,completeAlt,continuationKinds,counts,eligible,baseOutcomes,authority:false,optionProofs,admissionProofs,proof};
writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:result.seed,exactEarlierFields:result.exactEarlierFields,offers,admissions,attested,yields,sensory,completeBase,completeAlt,continuationKinds,counts,eligible:eligible.map(x=>({actor:x.actor,at:x.at,index:x.proposal.index,base:x.proposal.conditionalBase,candidate:x.proposal.options[0],action:x.query.options[x.proposal.index].action,old:x.old.reason,body:x.body.overall}))}));
