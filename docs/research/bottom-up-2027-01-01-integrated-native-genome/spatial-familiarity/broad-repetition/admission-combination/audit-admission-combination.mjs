// First matched causal rank and subsequent descriptive repeated own
// admissions, while previously verified curiosity modules remain active.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attestAdmission,createNativeAdmission} from './native-admission-port.mjs';import {admissionOpportunity} from './admission-opportunity.mjs';import {attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';
const key=JSON.stringify,same=(x,y)=>key(x)===key(y),hash=x=>createHash('sha256').update(key(x)).digest('hex'),tick=(f,x)=>f==='bindingReports'?x.h.t:x.endTick??x.t??x.observedAt??x.q?.t;
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const [active,withheld]=process.argv.slice(3,5).map(f=>JSON.parse(fs.readFileSync(f)));
eq(active.site,withheld.site);eq(active.noveltyArm,'multi');eq(withheld.noveltyArm,'multi');eq(active.plannedSeconds,720);eq(withheld.plannedSeconds,1800);
for(const d of [active,withheld]){eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);}
const a0=active.proposals.find(x=>x.proposal.kind==='admission-reuse'),b0=withheld.proposals.find(x=>x.proposal.kind==='admission-reuse');ok(a0&&b0);eq(a0.actor,b0.actor);eq(a0.t,b0.t);eq(a0.at,b0.at);eq(a0.proposal,b0.proposal);eq(a0.base,b0.base);eq(a0.priorOutcomes,b0.priorOutcomes);eq(a0.actual,a0.proposal.choice.action);eq(b0.actual,b0.base.action);ok(!same(a0.actual,b0.actual));
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries','locationFrames','noveltyQueries','noveltyDecisions','ownSelectionRecords','spatialQueries','spatialRoutes'];
const prefix={};for(const f of fields){const x=active[f].filter(r=>tick(f,r)<a0.t),y=withheld[f].filter(r=>tick(f,r)<a0.t);eq(x,y,f);prefix[f]=hash(x);}const ae=active.appraisalEvents.filter(x=>x.at<a0.at),we=withheld.appraisalEvents.filter(x=>x.at<a0.at);eq(ae,we);prefix.appraisalEvents=hash(ae);
const analyze=d=>{
 const menus=new Map(d.menus.map(m=>[key([m.view.actor,m.t]),m])),rows=new Map(),requests=new Map(),body=new Map(d.menuBodies.map(b=>[key([b.actor,b.t]),b])),accepted=d.admissionAccepted;
 for(const r of d.rows){const k=key([r.actorId,r.row.token]);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(r.row);if(r.row.kind==='request')requests.set(key([r.actorId,r.t]),r.row);}
 const ownRows=(actor,t)=>{const q=requests.get(key([actor,t]));ok(q);return rows.get(key([actor,q.token]));};
 const choices=d.proposals.filter(x=>x.proposal.kind==='admission-reuse'&&x.at<720),out=[];
 for(const p of choices){
  const g=p.proposal,s={...p.scope,scene:p.scene},m=menus.get(key([p.actor,p.t])),b=body.get(key([p.actor,p.t]));ok(m&&b);eq(m.actual,p.actual);eq(m.actualMatch,true);eq(m.need,'understanding');
  const memory=createNativeAdmission(s);let count=0;
  for(const r of accepted.filter(x=>x.actor===s.actor&&x.session===s.session&&x.epoch===s.epoch&&x.scene===s.scene&&x.t<p.t)){
   const {t,...record}=r,menu=menus.get(key([r.actor,t])),b0=body.get(key([r.actor,t]));ok(menu&&b0);
   const e={...menu,body:b0.body,lifecycle:b0.lifecycle},rr=ownRows(r.actor,t);
   eq(attestAdmission(s,e,rr),record);eq(memory.receive(e,rr),record);count++;
  }
  const query=motor=>({...s,target:p.base.action.targetId,cue:g.baseAdmission.evidence[0].cue,motion:'still',motor,at:p.at,sequence:Number.MAX_SAFE_INTEGER});
  eq(memory.predict(query(p.base.action.type)),g.baseAdmission);eq(memory.predict(query(g.choice.action.type)),g.admission);
  ok(g.baseAdmission.defer&&g.baseAdmission.denied>=2&&g.admission.admitted>0&&g.gap>0&&g.gap<1.5);
  eq(p.actual,d===active?g.choice.action:p.base.action);eq(m.trace.choices[m.trace.selected].action,p.actual);
  const rs=ownRows(p.actor,p.t),dispatch=rs.find(x=>x.kind==='dispatch-return'),completion=rs.find(x=>x.kind==='completion');ok(dispatch);if(dispatch.admitted)eq(dispatch.normalizedRequest,p.actual);if(completion)eq(completion.request,p.actual);
  const ownDispatch=attestAdmission(s,{...m,body:b.body,lifecycle:b.lifecycle},rs);ok(ownDispatch);eq(ownDispatch.effect,dispatch.admitted?'admitted':'no-work-refused');
  const c=completion?d.contacts.find(c=>c.actorId===p.actor&&same(c.completion.token,completion.token)&&c.completion.eventId===completion.eventId):null,own=c?attest(p.actor,c):null,typed=c?classifyTypedOutcome(p.actor,c):null;
  out.push({actor:p.actor,t:p.t,at:p.at,base:p.base.action,actual:p.actual,proofs:count,priorDenied:g.baseAdmission.denied,priorAdmitted:g.admission.admitted,dispatch:dispatch.admitted,code:completion?.result.code??null,paid:ownDispatch.effect==='no-work-refused'?0:completion?.result.durationSeconds??null,ownResult:own&&typed?.ok?typed.effect:null});
 }
 const prefixRequests=d.rows.filter(x=>x.t<720*60&&x.row.kind==='dispatch-return'),refusals=prefixRequests.filter(x=>!x.row.admitted&&x.row.synchronousCompletion&&!x.row.threw).length;
 return {choices:out,allSynchronousRefusals:refusals,actualNoveltyDecisions:d.noveltyDecisions.filter(x=>x.t<720*60&&x.activate).length,acceptedAdmissions:accepted.filter(x=>x.t<720*60&&x.effect==='admitted').length};
};
const aa=analyze(active),bb=analyze(withheld);eq(aa.choices[0].t,bb.choices[0].t);eq(bb.choices[0].dispatch,false);eq(bb.choices[0].paid,0);
const result={checks,seed:active.site.ecologySeed,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),firstMatched:{active:aa.choices[0],withheld:bb.choices[0]},descriptiveAfterDivergence:{active:aa,withheld:bb},authority:'existing independently verified own admission learner, unchanged native priorities and spatial curiosity; only first matched gate is causal'};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
