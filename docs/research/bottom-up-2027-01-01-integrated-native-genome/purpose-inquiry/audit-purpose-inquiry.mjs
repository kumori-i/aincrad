import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnPurposeProgress} from './own-purpose-progress.mjs';
import {createBodyChainMemory} from './body-chain-memory.mjs';
import {choosePurposeInquiry,continuePurposeInquiry} from './bounded-purpose-inquiry.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
const [active,withheld,prior]=process.argv.slice(2,5).map(p=>JSON.parse(fs.readFileSync(p))),key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t,dist=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y);
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
const scope=x=>({actor:x.actor,session:x.session,epoch:x.epoch,scene:x.scene}),purposeId=x=>key([x.kind,x.sourceId,x.techniqueId]);
eq(active.site,withheld.site);eq(withheld.site,prior.site);eq(active.inquiryArm,'active');eq(withheld.inquiryArm,'withheld');
for(const d of [active,withheld,prior]){eq(d.plannedSeconds,1440);eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);ok(Math.abs(d.seconds-1440)<1e-7);}
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','routePlans','routePaidPaths','routeReconsidered','routeWitnesses','routeOffers','purposeSignals','purposeOptions'];
for(const f of fields)eq(withheld[f],prior[f],f);
eq(withheld.appraisalEvents,prior.appraisalEvents);eq(withheld.ecologyValidation,prior.ecologyValidation);
for(const n of withheld.final){const p=prior.final.find(x=>x.id===n.id);for(const f of ['epoch','position','physiology','inventory'])eq(n[f],p[f],f);}
const first=active.inquiryDecisions.find(x=>x.matched),prefix={};
if(first){
 const w=withheld.inquiryOffers.find(x=>x.t===first.t&&x.actor===first.actor);ok(w);eq(first.query,w.query);eq(first.signal,w.signal);eq(first.choice,w.choice);eq(first.view,w.view);eq(first.remote,w.remote);eq(first.own,w.own);eq(first.action,w.action);eq(first.path,w.path);eq(first.choice.kind,'approach');eq(first.need,'understanding');
 for(const f of fields){const x=active[f].filter(x=>tick(x)<first.t),y=withheld[f].filter(x=>tick(x)<first.t);eq(x,y,f);prefix[f]=hash(x);}
 eq(active.appraisalEvents.filter(x=>x.at<first.query.at),withheld.appraisalEvents.filter(x=>x.at<first.query.at));prefix.appraisalEvents=hash(active.appraisalEvents.filter(x=>x.at<first.query.at));
}else{
 for(const f of fields){eq(active[f],withheld[f],f);prefix[f]=hash(active[f]);}eq(active.appraisalEvents,withheld.appraisalEvents);prefix.appraisalEvents=hash(active.appraisalEvents);
}
const armed=[];
for(const d of [active,withheld]){
 for(const p of d.inquiryOptions){
  const q=p.query,s=scope(q),m=createOwnPurposeProgress(s,{meaningfulProgress:20,minimumRemaining:80},(_,r)=>r);
  for(const r of d.routePaidPaths.filter(r=>r.actor===q.actor&&r.session===q.session&&r.epoch===q.epoch&&r.scene===q.scene&&r.endedAt<q.at).sort((a,b)=>a.endedAt-b.endedAt)){
   ok(m.receive({...s,purpose:purposeId(r.purpose),event:r.event,startedAt:r.startedAt,endedAt:r.endedAt,paid:r.paid,goal:r.point,waypoint:r.target,before:r.before,after:r.after,arrived:r.success}));
  }
  eq(m.query(q),p.signal);
  const mem=createBodyChainMemory(q.actor,q.session,q.epoch,(_,r)=>r);
  for(const r of p.own){ok(r.recognizedAt<q.at);ok(mem.receive(r));}
  const req={query:q,signal:p.signal,purpose:p.purpose,body:p.body,lifecycle:p.lifecycle,view:p.view,local:p.local,remote:p.remote,own:p.own,expect:v=>mem.expect(v),baseLength:p.baseLength,reach:80,vision:400,goal:p.goal};
  eq(p.goal?continuePurposeInquiry(req):choosePurposeInquiry(req),p.choice);
 }
 const matched=d.inquiryDecisions.filter(x=>x.matched);if(d.inquiryArm==='withheld')eq(matched.length,0);
 const receipts=[],per=new Map();
 for(const p of matched){
  const counts=per.get(p.k)??{approach:0,contact:0};counts[p.choice.kind]++;per.set(p.k,counts);
  eq(p.need,'understanding');eq(p.retainedRun,p.run,'incumbent learned procedure stays retained');
  const r=d.inquiryPaid.find(x=>x.actor===p.actor&&x.decisionTick===p.t);
  if(!r){receipts.push({actor:p.actor,kind:p.choice.kind,at:p.query.at,action:p.action,code:'no-paid-confirmation'});continue;}
  eq(r.exact,true);eq(r.receipt.request,p.action);eq(r.receipt.token.actor,p.actor);eq(r.receipt.token.session,p.query.session);eq(r.receipt.token.epoch,p.query.epoch);ok(r.receipt.result.durationSeconds>0);
  const rs=d.rows.filter(x=>key(x.row.token)===key(r.token)),begin=rs.find(x=>x.row.kind==='request'),dispatch=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');
  ok(begin&&dispatch&&end);eq(begin.t,p.t);eq(begin.row.start.position,p.query.position);eq(begin.row.start.at,p.query.at);eq(dispatch.row.admitted,true);eq(dispatch.row.threw,false);eq(end.row,r.receipt);eq(end.row.link,'exact-active-or-synchronous-request');ok(begin.row.recordSequence<dispatch.row.recordSequence&&dispatch.row.recordSequence<end.row.recordSequence);
  ok(!d.routePaidPaths.some(x=>key(x.token)===key(r.token)),'inquiry is not falsely credited to incumbent purpose');
  const featureDistance=dist(r.receipt.end.position,p.choice.source.position),arrived=p.choice.kind==='approach'&&r.receipt.result.ok===true&&r.receipt.result.code==='ARRIVED'&&r.receipt.arrival?.reported===true&&featureDistance<=80&&r.admission.matchedPath;
  let typed=null;
  if(p.choice.kind==='approach'){eq(p.choice.action,p.action);eq(p.choice.path,p.path);eq(r.admission.path,p.path);eq(r.admission.matchedPath,true);}
  else{eq(p.choice.kind,'contact');eq(p.action.targetId,p.choice.source.id);ok(p.choice.motors.includes(p.action.type));ok(p.menu?.length>0);eq(p.menu[0].action,p.action);ok(p.menu.every((c,i)=>i===0||p.menu[i-1].score>=c.score));ok(receipts.some(x=>x.kind==='approach'&&x.actor===p.actor&&x.arrived&&x.event===p.goal.arrival.event));const match=d.contacts.find(c=>key(c.completion.token)===key(r.token));if(match)typed=classifyTypedOutcome(p.actor,match);}
  receipts.push({actor:p.actor,k:p.k,kind:p.choice.kind,at:p.query.at,mode:p.choice.mode??p.goal?.mode,action:p.action,source:p.choice.source,code:r.receipt.result.code,paid:r.receipt.result.durationSeconds,event:r.receipt.eventId,arrived,featureDistance,result:r.receipt.result,typed:typed?{ok:typed.ok,effect:typed.effect,reason:typed.reason}:null,retainedRun:p.retainedRun,body:r.body});
 }
 for(const c of per.values()){ok(c.approach<=1);ok(c.contact<=1);}
 const resumed=receipts.filter(x=>x.kind==='approach').map(x=>({actor:x.actor,firstAfter:d.routePaidPaths.find(r=>r.actor===x.actor&&r.startedAt>x.at&&r.purpose.techniqueId===x.retainedRun?.techniqueId)??null}));
 armed.push({arm:d.inquiryArm,queries:d.inquiryQueries.length,options:d.inquiryOptions.length,counts:d.inquiryCounts,actualNativeOffers:d.inquiryOffers.length,matched:matched.length,receipts,resumed,eligibleRoutes:d.inquiryOptions.filter(x=>x.choice.reason==='eligible'&&x.choice.kind==='approach').map(x=>({actor:x.actor,t:x.t,at:x.query.at,choice:x.choice,baseLength:x.baseLength}))});
}
const result={checks,seed:active.site.ecologySeed,horizon:1440,withheldPriorExactFields:fields.length+1,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),first:first?{t:first.t,actor:first.actor,query:first.query,body:first.body,choice:first.choice,action:first.action,base:first.base,ordinaryAction:withheld.decisions.find(x=>x.actor===first.actor&&x.t===first.t)?.action}:null,armed,scope:'Bounded personally observed alternative to a stalled purpose; no assigned feature value, no fabricated original procurement progress, no task-specific reward. Paid ordinary contact may or may not provide information or relief.'};
fs.writeFileSync(process.argv[5],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
