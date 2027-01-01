import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {chooseReconsideredRoute} from './choose-reconsidered-route.mjs';
import {NPC_RULES} from './source/src/config.js';
const [active,shadow,prior]=process.argv.slice(2,5).map(p=>JSON.parse(fs.readFileSync(p)));
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t,dist=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y);
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
eq(active.site,shadow.site);eq(shadow.site,prior.site);eq(active.routeArm,'active');eq(shadow.routeArm,'shadow');eq(active.plannedSeconds,1440);eq(shadow.plannedSeconds,1440);
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents'];
for(const run of [active,shadow,prior]){eq(run.ecologyValidation.accepted,true);eq(run.proofDiagnostics.length,0);ok(Math.abs(run.seconds-1440)<1e-7);}
for(const f of fields)eq(shadow[f],prior[f],f);
eq(shadow.appraisalEvents,prior.appraisalEvents);eq(shadow.ecologyValidation,prior.ecologyValidation);
for(const z of shadow.final){const p=prior.final.find(x=>x.id===z.id);for(const f of ['epoch','position','physiology','inventory'])eq(z[f],p[f],f);}
const arms=[];
for(const run of [shadow,active]){
 const distinct=new Set(),rows=new Map(),plans=new Map(run.routePlans.map(x=>[x.scope.actor+':'+x.t,x]));
 for(const x of run.rows){const k=JSON.stringify(x.row.token);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(x);}
 for(const p of run.routePaidPaths){
  const key=p.actor+':'+p.event;ok(!distinct.has(key));distinct.add(key);const r=rows.get(JSON.stringify(p.token));ok(r);
  const req=r.find(x=>x.row.kind==='request'),dis=r.find(x=>x.row.kind==='dispatch-return')?.row,end=r.find(x=>x.row.kind==='completion')?.row;
  ok(req&&dis&&end);eq(dis.admitted,true);eq(dis.threw,false);eq(end.link,'exact-active-or-synchronous-request');eq(end.eventId,p.event);eq(end.end.at,p.endedAt);eq(end.result.durationSeconds,p.paid);eq(end.result.code,p.code);eq(end.route.index,p.index);eq(end.route.length,p.path.length);eq(end.route.endpoint,p.target);eq(req.row.start.at,p.startedAt);eq(req.row.start.position,p.before);eq(end.end.position,p.after);eq(req.t,p.t);eq(req.actorId,p.actor);eq(req.row.token.session,p.session);eq(req.row.token.epoch,p.epoch);eq(req.row.start.scene,p.scene);
  const plan=plans.get(p.actor+':'+p.t);ok(plan?.matched);eq(plan.path,p.path);eq(plan.plannedPath,p.path);eq(plan.purpose,p.purpose);eq(plan.point,p.point);eq(plan.selected,dis.normalizedRequest);
 }
 const offers=run.routeOffers.filter(x=>x.matched);
 ok(offers.length<=1);
 for(const o of offers){
  const w=run.routeWitnesses.find(x=>x.actor===o.actor&&x.t===o.t&&same(x.observation.selected,o.witness.selected));
  ok(w);const q=chooseReconsideredRoute({query:o.witness.query,signal:o.witness.signal,purpose:w.observation.purpose,point:w.observation.point,options:w.observation.alternatives,receipts:run.routePaidPaths.filter(x=>x.endedAt<o.witness.query.at),body:o.witness.body,lifecycle:'AWAKE',maxLength:w.observation.speed*(NPC_RULES.maxActionSeconds-1)});
  eq(q,o.offer);eq(q.reason,'eligible');eq(o.actual,run.routeArm==='active'?o.alternative.action:o.base.action);
  const dec=run.decisions.find(x=>x.actor===o.actor&&x.t===o.t);eq(dec.action,o.actual);eq(dec.need,'food');
  const plan=plans.get(o.actor+':'+o.t);ok(plan?.matched);eq(plan.path,run.routeArm==='active'?o.alternative.path:o.base.path);
 }
 arms.push({arm:run.routeArm,observedPlans:run.routePlans.length,paidPathReceipts:run.routePaidPaths.length,signals:run.routeReconsidered.length,options:run.routeWitnesses.length,opportunityReasons:Object.fromEntries([...new Set(run.routeWitnesses.map(x=>x.offer.reason))].map(k=>[k,run.routeWitnesses.filter(x=>x.offer.reason===k).length])),offers});
}
const ao=arms[1].offers[0],so=arms[0].offers[0];
const prefix={};if(ao||so){ok(ao&&so,'paired first eligible choice');eq(ao.t,so.t);eq(ao.actor,so.actor);eq(ao.witness,so.witness);eq(ao.offer,so.offer);eq(ao.base,so.base);eq(ao.alternative,so.alternative);ok(!same(ao.actual,so.actual));
 for(const f of fields){const x=active[f].filter(x=>tick(x)<ao.t),y=shadow[f].filter(x=>tick(x)<ao.t);eq(x,y,f);prefix[f]=hash(x);}
 eq(active.appraisalEvents.filter(x=>x.at<ao.witness.query.at),shadow.appraisalEvents.filter(x=>x.at<ao.witness.query.at));prefix.appraisalEvents=hash(active.appraisalEvents.filter(x=>x.at<ao.witness.query.at));
 for(const f of ['routePlans','routePaidPaths','routeReconsidered','routeWitnesses']){const x=active[f].filter(x=>x.t<ao.t&&(x.endedAt===undefined||x.endedAt<ao.witness.query.at)),y=shadow[f].filter(x=>x.t<ao.t&&(x.endedAt===undefined||x.endedAt<ao.witness.query.at));eq(x,y,f);prefix[f]=hash(x);}
}else {for(const f of fields){eq(active[f],shadow[f],f);prefix[f]=hash(active[f]);}eq(active.appraisalEvents,shadow.appraisalEvents);prefix.appraisalEvents=hash(active.appraisalEvents);}
const outcomes=[];
if(ao)for(const [run,o] of [[shadow,so],[active,ao]]){
 const p=run.routePaidPaths.find(x=>x.actor===o.actor&&x.t===o.t);ok(p,'completed changed choice');
 const chosen=run.routeArm==='active'?o.alternative:o.base;
 eq(p.path,chosen.path);eq(p.target,chosen.action.target);const purposePoint=o.witness.point;
 const decs=run.decisions.filter(x=>x.actor===o.actor&&x.t>o.t),foodMoves=run.routePaidPaths.filter(x=>x.actor===o.actor&&x.t>o.t&&same(x.purpose,o.witness.purpose));
 const samples=run.metabolicReceipts.filter(x=>x.actor===o.actor&&x.t>o.t&&x.request.type==='sample'&&x.receipt.result.ok&&x.receipt.result.code==='SWALLOWED');
 const b=run.bodySamples.filter(x=>x.actor===o.actor&&x.t>o.t);
 const feedback=run.authenticBodyFeedback.filter(x=>x.actor===o.actor&&x.t>o.t&&x.authentic&&x.feedback.effect==='sustained');
 outcomes.push({arm:run.routeArm,at:o.witness.query.at,actor:o.actor,chosen,code:p.code,receipt:{event:p.event,index:p.index,paid:p.paid,at:p.endedAt,after:p.after,before:p.before},progressToPurpose:dist(p.before,purposePoint)-dist(p.after,purposePoint),progressToEndpoint:dist(p.before,p.target)-dist(p.after,p.target),laterSamePurposeMoves:foodMoves.length,laterSamePurposeArrivals:foodMoves.filter(x=>x.code==='ARRIVED').length,laterSamePurposeTimeouts:foodMoves.filter(x=>x.code==='ACTION_TIMEOUT').length,laterFoodDecisions:decs.filter(x=>x.need==='food').length,paidSamples:samples.length,firstSample:samples[0]?{t:samples[0].t,request:samples[0].request,receipt:samples[0].receipt.result}:null,firstSustained:feedback[0]??null,sourceReached:run.routePaidPaths.filter(x=>x.actor===o.actor&&x.t>=o.t&&dist(x.after,purposePoint)<=100).length,bodyEnd:b.at(-1)?.body,energyEnd:b.at(-1)?.physiology.availableEnergyKcal});
}
const result={checks,seed:active.site.ecologySeed,horizon:1440,shadowPriorExactFields:fields.length+1,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),arms:arms.map(x=>({...x,offers:x.offers.map(o=>({t:o.t,actor:o.actor,witness:o.witness,offer:o.offer,base:o.base,alternative:o.alternative,arm:o.arm,actual:o.actual}))})),outcomes,policyChanged:!!ao,causalScope:'one opt-in prospective change only; no generalized success inference'};
fs.writeFileSync(process.argv[5],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,shadowPriorExactFields:result.shadowPriorExactFields,prefixFields:result.prefixFields,arms:arms.map(({offers,...x})=>({...x,offers:offers.length})),outcomes},null,2));
