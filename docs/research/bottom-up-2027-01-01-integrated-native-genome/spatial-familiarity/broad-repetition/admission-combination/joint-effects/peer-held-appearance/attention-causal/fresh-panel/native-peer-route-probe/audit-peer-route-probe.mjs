// Native observer-only route availability toward currently seen peer
// position. No route authority, no hidden peer destination, no expected
// continued proximity. Exact ordinary prefix required.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {bodyAllows,distance} from './peer-cue.mjs';
const [d,p]=process.argv.slice(3,5).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},key=JSON.stringify,same=(x,y)=>key(x)===key(y),hash=x=>createHash('sha256').update(key(x)).digest('hex'),tick=(f,x)=>f==='bindingReports'?x.h.t:x.endTick??x.t??x.observedAt??x.q?.t;
eq(d.site,p.site);eq(d.plannedSeconds,180);eq(p.plannedSeconds,900);eq(d.peerAppearanceArm,p.peerAppearanceArm);eq(d.peerAppearanceArm,'withheld');eq(d.jointArm,p.jointArm);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries','locationFrames','noveltyQueries','noveltyDecisions','ownSelectionRecords','spatialQueries','spatialRoutes','jointChoices','peerAppearanceObserved','peerAppearanceSelections'];
const prefix={};for(const f of fields){const a0=d[f].filter(x=>tick(f,x)<180*60),b0=p[f].filter(x=>tick(f,x)<180*60);eq(a0,b0,f);prefix[f]=hash(a0);}const ae=d.appraisalEvents.filter(x=>x.at<180-1e-6),be=p.appraisalEvents.filter(x=>x.at<180-1e-6);eq(ae,be);prefix.appraisalEvents=hash(ae);
const counts={},inc=k=>counts[k]=(counts[k]??0)+1,options=[];
eq(d.peerRouteCounts['actual-peer-route-query']??0,d.peerRouteQueries.length);
for(const q of d.peerRouteQueries){
 eq(q.authority,false);ok(q.peer?.id&&q.peer.id!==q.actor&&q.prior.peer.id===q.peer.id);ok(q.t>q.prior.t&&q.t-q.prior.t<=15);eq(q.position,q.prior.position);eq(q.distance,distance(q.position,q.peer.position));ok(q.distance>80&&q.distance<=400);
 const prev=d.frames.find(f=>f.actor===q.actor&&f.t===q.prior.t&&f.epoch===q.scope.epoch&&f.scene===q.scope.scene),m=d.menus.find(m=>m.view.actor===q.actor&&m.t===q.t),b=d.menuBodies.find(b=>b.actor===q.actor&&b.t===q.t);ok(prev&&m&&b);eq(prev.peer,q.prior.peer);eq(prev.position,q.prior.position);eq(m.view.position,q.position);eq(b.body,q.body);eq(m.need,'understanding');
 if(q.recoveryProtected)eq(q.protected,true);
 if(!q.route){inc('no-native-planner-option');continue;}
 eq(q.route.type,'move');const near=distance(q.route.target,q.peer.position)<=80;
 inc(near?'native-near-peer-endpoint':'planner-endpoint-not-near-peer');if(!near)continue;
 const seen=m.trace.choices.some(c=>same(c.action,q.route));eq(q.alreadyOffered,seen);
 if(q.protected||!bodyAllows(q.body,q.lifecycle)){inc('preserve-body-or-native-rank');continue;}
 inc('body-safe-unprotected-near-route');
 if(!q.alreadyOffered)inc('not-already-offered');
 if(q.priorAppearance>0)inc('prior-actor-observed-peer-held-appearance');
 options.push({actor:q.actor,t:q.t,at:q.at,peer:q.peer.id,distance:q.distance,priorAppearance:q.priorAppearance,route:q.route,alreadyOffered:q.alreadyOffered,base:q.base,authority:false});
}
const result={checks,seed:d.site.ecologySeed,authority:false,seconds:180,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),nativeQueryCounts:d.peerRouteCounts,counts,options};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,options:options.length}));
