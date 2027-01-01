// The new host observer must not alter native behavior. Independently link
// each exact payment summary to admitted native provenance; elapsed action
// duration is never interpreted as paid movement.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const [d,p]=process.argv.slice(3,5).map(f=>JSON.parse(fs.readFileSync(f)));
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
eq(d.site,p.site);eq(d.noveltyArm,p.noveltyArm);eq(d.plannedSeconds,300);eq(p.plannedSeconds,900);eq(d.jointArm,p.jointArm);eq(d.peerInquiryArm,p.peerInquiryArm);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries','locationFrames','noveltyQueries','noveltyDecisions','ownSelectionRecords','spatialQueries','spatialRoutes','jointChoices','peerAppearanceObserved','peerAppearanceSelections','peerRouteQueries','peerInquiryAssessments','peerInquirySelections'];
const cutoff=300*60,tick=(f,x)=>f==='bindingReports'?x.h.t:x.endTick??x.t??x.observedAt??x.q?.t;
const prefixes={};for(const f of fields){for(const x of [...d[f],...p[f]])ok(Number.isFinite(tick(f,x)),f);const x=d[f].filter(x=>tick(f,x)<cutoff),y=p[f].filter(x=>tick(f,x)<cutoff);eq(x,y,f);prefixes[f]=hash(x);}
const x=d.appraisalEvents.filter(e=>e.at<300-1e-6),y=p.appraisalEvents.filter(e=>e.at<300-1e-6);eq(x,y);prefixes.appraisalEvents=hash(x);
const paymentRows=[],stats={},seen=new Set(),byToken=new Map();for(const row of d.rows){const k=JSON.stringify([row.actorId,row.row.token]);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(row);}
const native=d.rows.filter(x=>x.row.kind==='completion'&&['move','swim','climb'].includes(x.row.request.type)&&x.row.token);
for(const group of d.paidMovement){
 const {actor,rows,stats:s}=group;stats[actor]=s;eq(s.dropped,0);eq(s.invalid,{});eq(s.finished,rows.length);eq(s.started,s.finished+(s.pending?1:0));
 for(const r of rows){
  eq(r.actor,actor);ok(Number.isSafeInteger(r.eventId));const k=JSON.stringify([actor,r.epoch,r.eventId]);ok(!seen.has(k));seen.add(k);
  const cc=native.filter(x=>x.actorId===actor&&x.row.eventId===r.eventId&&x.row.token.epoch===r.epoch);eq(cc.length,1);
  const e=cc[0],all=byToken.get(JSON.stringify([actor,e.row.token])),req=all.find(x=>x.row.kind==='request'),dis=all.find(x=>x.row.kind==='dispatch-return');
  ok(req&&dis&&dis.row.admitted&&!dis.row.threw);eq(r.action.type,e.row.request.type);eq(r.action.target,e.row.request.target);
  eq(dis.row.normalizedRequest,e.row.request);eq(r.start,req.row.start.position);eq(r.startedAt,req.row.start.at);
  eq(r.end,e.row.end.position);eq(r.endedAt,e.row.end.at);eq(r.scene,e.row.end.scene);eq(r.ok,e.row.result.ok);eq(r.code,e.row.result.code);
  ok(r.paidSeconds>=0&&r.paidSeconds<=r.endedAt-r.startedAt+1e-6);ok(r.fundedCalls>=0);ok(r.paidSeconds===0||r.fundedCalls>0);
  const selected=d.noveltyDecisions.find(m=>m.actor===actor&&m.t===req.t&&m.activate&&same(m.actual,e.row.request))??null;
  paymentRows.push({...r,elapsed:e.row.result.durationSeconds,selectedSpatial:!!selected});
 }
}
// Every ordinary admitted completed movement in this supported host must be
// linked; synchronous zero-time completions are excluded by real admission.
for(const e of native){const rows=byToken.get(JSON.stringify([e.actorId,e.row.token]));if(rows.some(x=>x.row.kind==='dispatch-return'&&x.row.admitted&&!x.row.threw))ok(seen.has(JSON.stringify([e.actorId,e.row.token.epoch,e.row.eventId])),'missing admitted movement');}
const output={checks,seed:d.site.ecologySeed,seconds:300,prefixFields:Object.keys(prefixes).length,prefixHash:hash(prefixes),stats,summary:{completed:paymentRows.length,paid:paymentRows.filter(q=>q.paidSeconds>0).length,paidBlocked:paymentRows.filter(q=>q.paidSeconds>0&&!q.ok).length,paidArrival:paymentRows.filter(q=>q.paidSeconds>0&&q.ok&&q.code==='ARRIVED').length,elapsedMinusPaid:paymentRows.reduce((v,q)=>v+q.elapsed-q.paidSeconds,0),selectedSpatial:paymentRows.filter(q=>q.selectedSpatial).length},paymentRows};
fs.writeFileSync(process.argv[2],JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify({...output,paymentRows:undefined}));
