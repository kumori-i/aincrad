// Matched native paid observation pause. The selector must use only the
// actual live earlier private forecast; no conditioned estimate means
// ordinary action. Compare same exact five-second witness opportunity.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {assessLearnedObservationPause} from './learned-observation-pause.mjs';
const [active,withheld,general,baseline,shadow]=process.argv.slice(3,8).map(p=>JSON.parse(fs.readFileSync(p)));let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=x=>{a.ok(x);checks++},key=JSON.stringify,same=(x,y)=>key(x)===key(y),hash=x=>createHash('sha256').update(key(x)).digest('hex'),tick=(f,x)=>f==='bindingReports'?x.h.t:x.endTick??x.t??x.observedAt??x.q?.t;
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries','locationFrames','noveltyQueries','noveltyDecisions','ownSelectionRecords','spatialQueries','spatialRoutes','jointChoices','peerAppearanceObserved','peerAppearanceSelections','peerRouteQueries'];
for(const [d,arm] of [[active,'active'],[withheld,'withheld'],[general,'general-only']]){eq(d.site,baseline.site);eq(d.pauseArm,arm);eq(d.plannedSeconds,420);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);ok(d.pauseChoices.length<=1);}
eq(baseline.plannedSeconds,900);
const full={};for(const f of fields){const x=withheld[f].filter(r=>tick(f,r)<25200),b=baseline[f].filter(r=>tick(f,r)<25200),y=general[f].filter(r=>tick(f,r)<25200);eq(x,b,f);eq(x,y,f);full[f]=hash(x);}const fullApp=withheld.appraisalEvents.filter(x=>x.at<420-1e-6);eq(fullApp,baseline.appraisalEvents.filter(x=>x.at<420-1e-6));eq(fullApp,general.appraisalEvents.filter(x=>x.at<420-1e-6));full.appraisalEvents=hash(fullApp);
const g=active.pauseChoices[0]??null,c=withheld.pauseChoices[0]??null,c0=general.pauseChoices[0]??null,priorShadow=shadow.out.find(x=>x.seed===active.site.ecologySeed)?.eligible[0]??null;
if(g){ok(c&&c0&&priorShadow);for(const x of [c,c0]){eq(x.actor,g.actor);eq(x.t,g.t);eq(x.scope,g.scope);eq(x.v,g.v);eq(x.z,g.z);eq(x.without,g.without);eq(x.activate,false);}eq(g.activate,true);eq(g.actor,priorShadow.actor);eq(g.t,priorShadow.t);eq(g.z,priorShadow.z);}
else{eq(c,null);eq(c0,null);}
const cutoff=g?.t??25200,at=g?.at??420-1e-6,prefix={};for(const f of fields){const x=active[f].filter(r=>tick(f,r)<cutoff),y=withheld[f].filter(r=>tick(f,r)<cutoff);eq(x,y,f);prefix[f]=hash(x);}const ap=active.appraisalEvents.filter(x=>x.at<at);eq(ap,withheld.appraisalEvents.filter(x=>x.at<at));prefix.appraisalEvents=hash(ap);
function slot(d,scope){return d.observedChangeLive.find(x=>same(x.scope,scope));}
function verify(d){let used=false;let count=0;for(const p of d.pauseAssessments){const v=p.v,q=d.peerRouteQueries.find(x=>x.actor===p.actor&&x.t===p.t),m=d.menus.find(m=>m.view.actor===p.actor&&m.t===p.t);ok(q&&m);eq(q.base,v.base);eq(q.body,v.body);eq(q.scope,v.scope);eq(v.protected,q.protected||used);
 const target=q.base.action.targetId??q.base.origin?.objectId??null,known=!!target&&m.records.some(x=>x.actor===q.actor&&x.session===q.scope.session&&x.epoch===q.scope.epoch&&x.at<q.at&&x.target===target&&x.kind==='change'&&(q.base.action.type==='move'||x.verb===q.base.action.type));eq(v.currentKnownUseful,known);
 const port=slot(d,v.scope),w=port?.queries.find(x=>x.t===p.t);ok(w);const f=w.prediction;eq(v.forecast,{t:p.t,horizonSeconds:5,general:f.general.p,conditioned:f.coarse.p,generalCount:f.general.count,contextCount:f.coarse.count,authority:false});eq(f.authority,false);
 const z=assessLearnedObservationPause(v.scope,v,(_,x)=>same(x,v.forecast)?v.forecast:null),generalForecast={...v.forecast,conditioned:v.forecast.general},without=assessLearnedObservationPause(v.scope,{...v,forecast:generalForecast},(_,x)=>same(x,generalForecast)?generalForecast:null);eq(z,p.z);eq(without,p.without);ok(without.reason!=='eligible-observation-pause');
 if(z.reason==='eligible-observation-pause'){eq(used,false);used=true;count++;const choose=d.pauseChoices[0];ok(choose);eq(choose.z,z);eq(m.actual,choose.actual);eq(m.actualMatch,true);if(d.pauseArm==='active'){eq(choose.actual,z.choice);eq(m.trace.choices[m.trace.selected].action,z.choice);}else eq(choose.actual,z.base.action);}
 }
 eq(count,d.pauseChoices.length);
}
for(const d of [active,withheld,general])verify(d);
let arms=[];
if(g){
 for(const d of [active,withheld,general]){
  const s=slot(d,g.scope),base=slot(baseline,g.scope);ok(s&&base);
  eq(s.training.filter(x=>x.recognizedTick<g.t),base.training.filter(x=>x.recognizedTick<g.t));
  eq(s.queries.filter(x=>x.t<g.t),base.queries.filter(x=>x.t<g.t));
  const choice=d.pauseChoices[0],r=d.rows.filter(x=>x.actorId===g.actor&&x.t===g.t&&x.row.kind==='request');eq(r.length,1);const req=r[0].row,rs=d.rows.filter(x=>x.actorId===g.actor&&same(x.row.token,req.token)),dis=rs.find(x=>x.row.kind==='dispatch-return')?.row,end=rs.find(x=>x.row.kind==='completion')?.row??null;ok(dis);eq(dis.normalizedRequest,choice.actual);eq(req.start.at,g.at);eq(req.token.session,g.scope.session);eq(req.token.epoch,g.scope.epoch);
  if(d.pauseArm==='active'){ok(dis.admitted&&!dis.threw&&end);eq(end.request,choice.actual);eq(end.link,'exact-active-or-synchronous-request');ok(end.result.durationSeconds>0&&end.result.durationSeconds<=5+1/60+1e-8);eq(end.result.ok,true);eq(end.result.code,'WAITED');}
  const start=g.t,stop=g.t+300,frames=d.frames.filter(f=>f.actor===g.actor&&f.t>start&&f.t<=stop&&f.epoch===g.scope.epoch&&f.scene===g.scope.scene&&f.awake),witnesses=s.witnesses.filter(x=>x.begin>=start&&x.end<=stop);
  const visible=frames.filter(f=>f.peer?.id===g.scope.actor?false:!!f.peer?.id);
  arms.push({arm:d.pauseArm,actual:choice.actual,paid:{admitted:dis.admitted,result:end?.result??null,endAt:end?.end?.at??null},window:{frames:frames.length,visible:visible.length,witnesses},laterWitnesses:s.witnesses.filter(x=>x.begin>=stop).length,finalBodies:d.bodySamples.filter(x=>x.t===d.bodySamples.at(-1)?.t).map(b=>({actor:b.actor,body:b.body}))});
 }
 eq(arms[1].window,arms[2].window);
}
const result={checks,authority:'first learned optional pause only; no generalized skill claim',seed:active.site.ecologySeed,gate:g?{actor:g.actor,t:g.t,at:g.at,choice:g.z,scope:g.scope,body:g.v.body}:null,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),controlPrefixHash:hash(full),arms};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
