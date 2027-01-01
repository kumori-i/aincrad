import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnPurposeProgress} from './own-purpose-progress.mjs';
import {createBodyChainMemory} from './body-chain-memory.mjs';
import {appraiseBodyPaths} from './body-relevance.mjs';
import {cue,bodyAllows} from './peer-cue.mjs';
const [live,prior,offline]=process.argv.slice(2,5).map(p=>JSON.parse(fs.readFileSync(p))),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
eq(live.site,prior.site);eq(live.plannedSeconds,1440);eq(live.ecologyValidation,prior.ecologyValidation);eq(live.proofDiagnostics.length,0);
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','appraisalEvents','routePlans','routePaidPaths','routeReconsidered','routeWitnesses','routeOffers'];
for(const f of fields)eq(live[f],prior[f],f);
for(const n of live.final){const p=prior.final.find(x=>x.id===n.id);for(const k of ['epoch','position','physiology','inventory'])eq(n[k],p[k],k);}
const out=[],actual=new Set(),scope=x=>({actor:x.actor,session:x.session,epoch:x.epoch,scene:x.scene}),purposeId=x=>JSON.stringify([x.kind,x.sourceId,x.techniqueId]);
for(const p of live.purposeOptions){
 const q=p.query.query,s=scope(q),w=p.query;
 const m=createOwnPurposeProgress(s,{meaningfulProgress:20,minimumRemaining:80},(_,r)=>r);
 for(const r of live.routePaidPaths.filter(r=>r.actor===q.actor&&r.session===q.session&&r.epoch===q.epoch&&r.scene===q.scene&&r.endedAt<q.at).sort((a,b)=>a.endedAt-b.endedAt)){
  ok(m.receive({...s,purpose:purposeId(r.purpose),event:r.event,startedAt:r.startedAt,endedAt:r.endedAt,paid:r.paid,goal:r.point,waypoint:r.target,before:r.before,after:r.after,arrived:r.success}));
 }
 eq(m.query(q),w.signal);
 const d=live.decisions.find(x=>x.t===p.t&&x.actor===p.actor),matched=d?.need==='food'&&same(d.action,w.selected);
 if(!matched){out.push({actor:p.actor,t:p.t,matched:false});continue;}
 actual.add(p.actor+':'+p.t);
 const o=offline.out.find(x=>x.actor===p.actor)?.signals.find(x=>x.t===p.t);ok(o);eq(w.signal,o.signal);eq(q,o.query);
 eq(p.view.actor,p.actor);eq(p.view.elapsed,q.at);eq(p.view.position,q.position);eq(w.bodyEligible,bodyAllows(w.body,'AWAKE'));
 const mem=createBodyChainMemory(q.actor,q.session,q.epoch,(_,r)=>r);
 for(const r of p.actualOwnBodyMemory){ok(r.recognizedAt<q.at);ok(mem.receive(r));}
 for(const c of p.options){
  const v=p.view.objects.find(x=>x.id===c.object.id);eq(v,c.object);ok(!p.view.inventory.includes(v.id));ok(dist(v.position,q.position)<=80);ok(v.count>0&&v.motion==='still');eq(v.scene,q.scene);
  const expected=mem.expect({...s,at:q.at,sourceTarget:v.id,sourceCue:cue(v),firstMotor:c.action.type});
  eq(c.assessment,appraiseBodyPaths(expected,w.body));eq(c.untried,c.trial.attempts===0);
 }
 const near=p.options.filter(x=>!x.selfAdverse&&!x.assessment.adverse);
 out.push({actor:p.actor,t:p.t,at:q.at,matched:true,body:w.body,bodyEligible:w.bodyEligible,actualPaidPurposeEvidence:w.signal.evidence,localOptions:near.map(x=>({action:x.action,cue:cue(x.object),trial:x.trial,assessment:x.assessment})),supported:near.filter(x=>x.assessment.eligible).length,untried:near.filter(x=>x.untried).length,visibleCurrentObjects:p.view.objects.filter(x=>x.scene===q.scene&&x.motion==='still'&&x.count>0&&!p.view.inventory.includes(x.id)).map(x=>({id:x.id,cue:cue(x),distance:dist(x.position,q.position)})),movingObserved:p.view.objects.filter(x=>x.scene===q.scene&&x.motion==='moving'&&!p.view.inventory.includes(x.id)).map(x=>({cue:cue(x),distance:dist(x.position,q.position)})),postChoiceOnly:o.postChoiceOnly});
}
const expected=offline.out.flatMap(x=>x.signals.map(y=>y.actor+':'+y.t));eq([...actual].sort(),expected.sort());
const result={checks,exactFields:fields.length,prefixHash:hash(fields.map(f=>hash(live[f]))),actualSignals:actual.size,bodyEligible:out.filter(x=>x.matched&&x.bodyEligible).length,eligibleWithSupportedLocal:out.filter(x=>x.matched&&x.bodyEligible&&x.supported>0).length,eligibleWithUntriedLocal:out.filter(x=>x.matched&&x.bodyEligible&&x.untried>0).length,out,policyChanged:false};
fs.writeFileSync(process.argv[5],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,out:out.map(({actualPaidPurposeEvidence,localOptions,visibleCurrentObjects,...s})=>({...s,localOptions:localOptions?.length,visibleCurrentObjects:visibleCurrentObjects?.length}))},null,2));
