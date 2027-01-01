// Exact comparator for one actual retained purpose across paid choices.
// Prior ordinary and preparation-only worlds are retained; all subsequent
// actions/rewards remain native. No private peer state enters the learner.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {nativeFormPreparedGoal,nativeQueryPreparedGoal} from './native-prepared-inquiry-port.mjs';
import {createGeneralSpecificPredictor} from './general-specific.mjs';import {outcomes,attest} from './native-prediction-port.mjs';
import {looseOrigin,ownCustody,sampleReceipt,attestProcedure} from './native-loose-port.mjs';
const [shadow,active,oldPrepared,ordinary]=process.argv.slice(2,6).map(p=>JSON.parse(fs.readFileSync(p)));
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;},key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t;
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback'];
eq(shadow.site,active.site);eq(shadow.site,oldPrepared.site);eq(shadow.site,ordinary.site);eq(shadow.preparedArm,'shadow');eq(active.preparedArm,'active');eq(shadow.plannedSeconds,1140);eq(active.plannedSeconds,1140);
for(const d of [shadow,active,oldPrepared,ordinary]){eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);eq(d.residueArm,'on');}
const cutoff=Math.round(shadow.seconds*60),prefix={};for(const f of fields){ok(shadow[f].every(x=>Number.isFinite(tick(x))&&tick(x)<=cutoff),f);eq(shadow[f],oldPrepared[f].filter(x=>Number.isFinite(tick(x))&&tick(x)<=cutoff),'preparation-only parity '+f);prefix[f]=hash(shadow[f]);}
eq(shadow.appraisalEvents,oldPrepared.appraisalEvents.filter(x=>x.at<=shadow.seconds+1e-8));prefix.appraisalEvents=hash(shadow.appraisalEvents);eq(shadow.capacityOffers,oldPrepared.capacityOffers);eq(shadow.capacityOffers,active.capacityOffers);
const base={seed:shadow.site.ecologySeed,seconds:active.seconds,preparedShadowPrefixFields:Object.keys(prefix).length,preparedShadowPrefixHash:hash(prefix)};
function inspect(d){
 const replay=[];let goal=null;
 for(const e of d.preparedEvents){
  const m=d.menus.find(x=>x.t===e.t&&x.view.actor===e.actor),b=d.menuBodies.find(x=>x.t===e.t&&x.actor===e.actor);ok(m&&b);
  const offered=d.capacityOffers.find(x=>x.actor===e.actor);ok(offered);const scope=offered.scope;
  if(e.phase==='formation'){
   const f=nativeFormPreparedGoal(scope,offered,m,b.body,b.lifecycle,d.menus,d.decisions,d.rows);const {t,actor,phase,...actual}=e;eq(f,actual,'exact native prepared formation');goal=f.goal??null;
   replay.push({t:e.t,phase:e.phase,reason:f.reason});continue;
  }
  ok(goal);eq(e.goal,goal);eq(e.body,b.body);
  const model=createGeneralSpecificPredictor(scope.actor,scope.session,scope.epoch,outcomes,attest);
  for(const c of d.contacts.filter(x=>x.actorId===scope.actor&&x.endTick<m.t))model.receive(c);
  // Prospective callback always sees incumbent index zero, independent of
  // chosen active trace. Only the observed candidate set is provided.
  const query=nativeQueryPreparedGoal(scope,goal,{...m,trace:{...m.trace,selected:0}},b.body,b.lifecycle,model,d.decisions,d.contacts);
  eq(query,e.query,'exact own decision replay');model.close();
  replay.push({t:e.t,phase:e.phase,reason:query.reason,options:query.options?.map(x=>({motor:x.choice.action.type,pChange:x.pChange,support:x.support.length})),attempts:query.attempts});
 }
 for(const o of d.preparedOffers){
  const m=d.menus.find(x=>x.t===o.t&&x.view.actor===o.actor),event=d.preparedEvents.find(x=>x.t===o.t&&x.actor===o.actor&&x.phase==='query');
  ok(m&&event);eq(o.query,event.query);eq(o.goal,event.goal);eq(m.actual,o.actual);eq(m.need,'understanding');eq(o.query.reason,'eligible');
  eq(m.trace.selected,d.preparedArm==='active'?o.query.index:0);eq(o.actual,d.preparedArm==='active'?o.query.choice.action:o.query.base.action);
 }
 return {replay,goal,offers:d.preparedOffers.map(x=>({t:x.t,actor:x.actor,choice:x.query.choice.action,base:x.query.base.action,actual:x.actual,attempts:x.query.attempts,forecast:x.query.forecast,support:x.query.support}))};
}
const replayShadow=inspect(shadow),replayActive=inspect(active);
if(!shadow.preparedOffers.length||!active.preparedOffers.length){eq(shadow.preparedOffers.length,active.preparedOffers.length);for(const f of fields)eq(shadow[f],active[f],f);eq(shadow.appraisalEvents,active.appraisalEvents);const r={...base,checks,replayShadow,replayActive,result:'no-genuine-inquiry-gate'};fs.writeFileSync(process.argv[6],JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r,null,2));process.exit(0);}
const q=shadow.preparedOffers[0],z=active.preparedOffers[0],strip=({arm,actual,...x})=>x;eq(strip(q),strip(z),'exact first retained inquiry choice');
const t=q.t,actor=q.actor,target=q.goal.target,scope=q.scope,prev={};for(const f of fields){const x=shadow[f].filter(x=>Number.isFinite(tick(x))&&tick(x)<t);eq(x,active[f].filter(x=>Number.isFinite(tick(x))&&tick(x)<t),'pre-inquiry '+f);prev[f]=hash(x);}
const sm=shadow.menus.find(m=>m.t===t&&m.view.actor===actor),am=active.menus.find(m=>m.t===t&&m.view.actor===actor);ok(sm&&am);eq(sm.view,am.view);eq(sm.trace.choices,am.trace.choices);eq(shadow.appraisalEvents.filter(x=>x.at<sm.at),active.appraisalEvents.filter(x=>x.at<sm.at));
eq(shadow.preparedEvents.filter(x=>x.t<=t),active.preparedEvents.filter(x=>x.t<=t));
const originTime=q.goal.preparedAt,sequenceWindow=q.goal.motors;
function physical(d){
 const contacts=d.contacts.filter(x=>x.actorId===actor&&x.start?.scene===scope.scene&&x.start?.epoch===scope.epoch&&x.request?.targetId===target&&x.start.elapsed>=originTime-2).map(x=>({t:x.t,endTick:x.endTick,record:attest(actor,x)})).filter(x=>x.record);
 const steps=contacts.filter(x=>x.record.startedAt>=originTime-2&&x.record.at<=sm.at+180),positive=x=>['material-detached','custody-acquired'].includes(x.record.effect);
 const firstPhysical=steps.find(positive)??null,firstOpened=steps.find(x=>positive(x)&&sequenceWindow.includes(x.record.motor))??null;
 const origins=d.contacts.map(looseOrigin).filter(Boolean),custody=d.contacts.map(ownCustody).filter(Boolean),groups=new Map();for(const r of d.rows){const k=key(r.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
 const sampled=[...groups.values()].map(sampleReceipt).filter(Boolean);
 const after=d.chainReceipts.filter(x=>x.record.actor===actor&&x.record.session===scope.session&&x.record.epoch===scope.epoch&&x.record.sourceTarget===target&&x.record.acquiredAt>=originTime-2&&x.record.sampledAt>x.record.acquiredAt).flatMap(x=>attestProcedure(x.record,origins,custody,sampled,d.rows)?[x.record]:[]);
 const ownOut=origins.filter(o=>o.actor===actor&&o.session===scope.session&&o.epoch===scope.epoch&&o.source===target&&o.at>=originTime-2);
 return {steps,firstPhysical,firstOpened,ownOut,verifiedBody:after,finalBody:d.bodySamples.filter(x=>x.actor===actor).at(-1)?.body};
}
const actualActive=physical(active),actualShadow=physical(shadow),actualOrdinary=physical(ordinary);
const offerReceipts=[];
for(const o of active.preparedOffers){const c=active.contacts.filter(x=>x.actorId===actor&&x.t===o.t&&sameAction(x.request,o.actual));const r=c.length===1?attest(actor,c[0]):null;offerReceipts.push({t:o.t,actual:o.actual,receipt:r,paid:r?.paid??null});}
function sameAction(a,b){return a?.type===b?.type&&a?.targetId===b?.targetId;}
const out={...base,checks,preInquiryFields:Object.keys(prev).length+1,preInquiryHash:hash(prev),gate:{t,at:sm.at,actor,target},replayShadow,replayActive,offerReceipts,actualActive,actualShadow,actualOrdinary,result:actualActive.firstOpened?'observed-newly-available-positive':'no-positive-followthrough'};
fs.writeFileSync(process.argv[6],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,result:out.result,gate:out.gate,shadow:replayShadow.offers,active:replayActive.offers,offerReceipts,firstPhysical:{ordinary:actualOrdinary.firstPhysical?.record,preparedOnly:actualShadow.firstPhysical?.record,inquiry:actualActive.firstPhysical?.record},firstOpened:{ordinary:actualOrdinary.firstOpened?.record,preparedOnly:actualShadow.firstOpened?.record,inquiry:actualActive.firstOpened?.record},verifiedBody:{ordinary:actualOrdinary.verifiedBody,preparedOnly:actualShadow.verifiedBody,inquiry:actualActive.verifiedBody},retirement:replayActive.replay.at(-1)},null,2));
