import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createAdmissionMemory} from './admission-memory.mjs';import {attestAdmission} from './native-admission-port.mjs';import {mobileAdmissionOpportunity} from './mobile-admission-opportunity.mjs';
const key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),same=(x,y)=>key(x)===key(y),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t,ft=(f,x)=>f==='bindingReports'?x.h.t:tick(x);let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries'];
const [full,active,withheld]=process.argv.slice(2,5).map(x=>JSON.parse(fs.readFileSync(x))),H=960*60;
eq(full.site,active.site);eq(active.site,withheld.site);eq(active.mobileArm,'active');eq(withheld.mobileArm,'withheld');eq(withheld.plannedSeconds,960);eq(active.plannedSeconds,960);
for(const d of [full,active,withheld]){eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);}
const prefix=(x,y,t,at,skipMobileProposal=false)=>{const s={};for(const f of fields){const filter=r=>ft(f,r)<t&&(!skipMobileProposal||f!=='proposals'||r.proposal.kind!=='mobile-admission-inquiry');const xx=x[f].filter(filter),yy=y[f].filter(filter);eq(xx,yy,f);s[f]={n:xx.length,hash:hash(xx)};}const xx=x.appraisalEvents.filter(r=>r.at<at),yy=y.appraisalEvents.filter(r=>r.at<at);eq(xx,yy);s.appraisalEvents={n:xx.length,hash:hash(xx)};return {fields:Object.keys(s).length,records:Object.values(s).reduce((n,x)=>n+x.n,0),hash:hash(s)};};
const baseline=prefix(full,withheld,H+1,withheld.seconds+1e-8,true);
const as=active.mobileQueries.filter(x=>x.reason==='eligible'),ws=withheld.mobileQueries.filter(x=>x.reason==='eligible');ok(as.length<=1);eq(as.length,ws.length);
let matched=null,gate=null,arms=[];
if(as.length){const q=as[0];eq(q,ws[0]);matched=prefix(active,withheld,q.t,q.entry.at);gate={t:q.t,scope:q.scope,at:q.entry.at,z:q.z,body:q.entry.body};
 for(const d of [active,withheld]){
  const mdl=createAdmissionMemory(q.scope,(_,r)=>r);
  for(const r of d.admissionAccepted.filter(x=>x.actor===q.actor&&x.session===q.scope.session&&x.epoch===q.scope.epoch&&x.scene===q.scope.scene&&x.t<q.t)){
   const m=d.menus.find(x=>x.t===r.t&&x.view.actor===r.actor),b=d.menuBodies.find(x=>x.t===r.t&&x.actor===r.actor),rq=d.rows.find(x=>x.t===r.t&&x.actorId===r.actor&&x.row.kind==='request'),rr=d.rows.filter(x=>x.actorId===r.actor&&same(x.row.token,rq.row.token)).map(x=>x.row);
   const z=attestAdmission(q.scope,{...m,body:b.body,lifecycle:b.lifecycle},rr);eq(z,Object.fromEntries(Object.entries(r).filter(([k])=>k!=='t')));eq(mdl.receive(z),z);
  }
  eq(mdl.inspect(),q.prior);eq(mobileAdmissionOpportunity(q.entry,q.scope,mdl,d.decisions),q.z);
  const m=d.menus.find(x=>x.t===q.t&&x.view.actor===q.actor),p=d.proposals.find(x=>x.t===q.t&&x.actor===q.actor),expected=d.mobileArm==='active'?q.z.choice.action:q.z.base.action;
  eq(p.actual,expected);eq(m.actual,expected);eq(m.trace.selected,d.mobileArm==='active'?q.z.index:0);ok(m.actualMatch);
  const rq=d.rows.filter(x=>x.t===q.t&&x.actorId===q.actor&&x.row.kind==='request');eq(rq.length,1);
  const rr=d.rows.filter(x=>x.actorId===q.actor&&same(x.row.token,rq[0].row.token)),di=rr.find(x=>x.row.kind==='dispatch-return'),end=rr.find(x=>x.row.kind==='completion');ok(di&&end&&end.row.link==='exact-active-or-synchronous-request');eq(end.row.request,expected);
  if(di.row.admitted)eq(di.row.normalizedRequest,expected);
  arms.push({arm:d.mobileArm,actual:expected,receipt:{admitted:di.row.admitted,ok:end.row.result.ok,code:end.row.result.code,paid:!!(di.row.admitted&&!di.row.threw&&end.row.result.durationSeconds>0),duration:end.row.result.durationSeconds??0,event:end.row.eventId,endAt:end.row.end.at}});
 }
}else matched=prefix(active,withheld,H+1,active.seconds+1e-8);
fs.writeFileSync(process.argv[5],JSON.stringify({checks,baseline,matched,gate,arms,interpretation:'choice between native available inquiry actions from own admission evidence; admission and paid contact do not imply useful material or nutritional relief'},null,2)+'\n');
console.log(JSON.stringify({checks,baseline,matched,gate,arms}));
