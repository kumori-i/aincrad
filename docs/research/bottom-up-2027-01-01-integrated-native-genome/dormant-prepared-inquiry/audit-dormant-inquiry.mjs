import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {nativeDormantInquiry,suspendableInquiryReason,attestOwnNoWorkRefusal} from './dormant-prepared-inquiry-port.mjs';
import {nativeFormPreparedGoal} from './native-prepared-inquiry-port.mjs';
import {createGeneralSpecificPredictor} from './general-specific.mjs';import {outcomes,attest} from './native-prediction-port.mjs';
const [live,prior]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p))),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
eq(live.site,prior.site);eq(live.seconds,prior.seconds);eq(live.plannedSeconds,prior.plannedSeconds);eq(live.dormantVersion,1);eq(live.preparedArm,'active');eq(live.ecologyValidation,prior.ecologyValidation);eq(live.proofDiagnostics.length,0);eq(live.capacityOffers,prior.capacityOffers);
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','appraisalEvents'],parity={};
for(const f of fields){eq(live[f],prior[f],f);parity[f]=hash(live[f]);}
const strip=x=>({t:x.t,actor:x.actor,actual:x.actual,goal:x.goal,base:x.query.base,choice:x.query.choice,index:x.query.index});
eq(live.preparedOffers.map(strip),prior.preparedOffers.map(strip),'no additional intervention');
let goal=null,scope=null;const lifecycle=[];
for(const e of live.preparedEvents){
 const m=live.menus.find(x=>x.t===e.t&&x.view.actor===e.actor),b=live.menuBodies.find(x=>x.t===e.t&&x.actor===e.actor),offer=live.capacityOffers.find(x=>x.actor===e.actor);ok(m&&b&&offer);scope=offer.scope;
 if(e.phase==='formation'){const f=nativeFormPreparedGoal(scope,offer,m,b.body,b.lifecycle,live.menus,live.decisions,live.rows);const {t,actor,phase,...actual}=e;eq(f,actual);goal=f.goal;lifecycle.push({phase:'formed',t:e.t,at:m.at});continue;}
 ok(goal);eq(e.goal,goal);eq(e.body,b.body);
 const model=createGeneralSpecificPredictor(scope.actor,scope.session,scope.epoch,outcomes,attest);for(const c of live.contacts.filter(x=>x.actorId===scope.actor&&x.endTick<m.t))model.receive(c);
 const q=nativeDormantInquiry(scope,goal,{...m,trace:{...m.trace,selected:0}},b.body,b.lifecycle,model,live.decisions,live.contacts,live.rows);eq(q,e.query,'actual dormant query replay');model.close();
 if(q.reason==='native-already-supported')eq(m.actual,q.choice.action,'ordinary selected the same supported continuation');
 for(const refusal of q.refusals??[]){const d=live.decisions.find(x=>x.actor===scope.actor&&x.t===refusal.t);eq(attestOwnNoWorkRefusal(scope,d,live.rows),refusal,'same paid-zero refusal receipt');}
 lifecycle.push({phase:'query',t:e.t,at:m.at,reason:q.reason,suspended:suspendableInquiryReason(q.reason),actual:m.actual,choice:q.choice?.action??null,attempts:q.attempts??[],refusals:q.refusals??[]});
}
const formed=lifecycle.find(x=>x.phase==='formed'),suspended=lifecycle.find(x=>x.suspended),resumed=lifecycle.find(x=>x.reason==='native-already-supported'&&x.refusals.length&&x.attempts.some(a=>a.effect==='observed-nondetachment')),achieved=lifecycle.find(x=>x.reason==='physical-purpose-achieved');
const proof=achieved?.attempts.find(x=>x.effect==='material-detached'||x.effect==='custody-acquired');
const result={checks,seed:live.site.ecologySeed,ordinaryParityFields:Object.keys(parity).length,ordinaryParityHash:hash(parity),activeChoices:live.preparedOffers.map(strip),lifecycle,retainedAcrossNoWork:!!(formed&&suspended&&resumed&&proof),goalToPositiveSeconds:proof&&formed?proof.at-formed.at:null,additionalPolicyChange:false};
fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
