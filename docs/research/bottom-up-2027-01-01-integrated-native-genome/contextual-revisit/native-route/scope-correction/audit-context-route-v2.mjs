import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createOwnContextRevisitInquiry} from './own-context-revisit-inquiry.mjs';import {assessContextRevisit} from './context-revisit-arbitration.mjs';
const key=JSON.stringify,same=(a,b)=>key(a)===key(b),hash=x=>createHash('sha256').update(key(x)).digest('hex'),scope=f=>({actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene}),appearance=c=>[c.appearance.shape,c.appearance.texture,c.appearance.color],context=f=>[f.ambient.weather,f.ambient.timeOfDay],ambient=f=>[f.ambient.warmth,f.ambient.wind,f.ambient.precipitation],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t,ft=(f,x)=>f==='bindingReports'?x.h.t:tick(x);let checks=0;
const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const [active,withheld,prior,invalidWithheld]=process.argv.slice(3,7).map(f=>JSON.parse(fs.readFileSync(f)));eq(active.site,withheld.site);eq(active.contextArm,'active');eq(withheld.contextArm,'withheld');eq(active.site.ecologySeed,prior.seed);
for(const d of [active,withheld]){eq(d.plannedSeconds,1500);eq(d.noveltyArm,'multi');eq(d.needArm,'withheld');eq(d.sampleArm,'multi');eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);ok(d.contextDecisions.length<=1);}
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries','noveltyQueries','noveltyDecisions','ownSelectionRecords','spatialQueries','spatialRoutes','contextExperiences','contextQueries'];
const first=active.contextDecisions[0]??null,other=withheld.contextDecisions[0]??null;if(first){ok(other);eq(first.t,other.t);eq(first.actor,other.actor);eq(first.view,other.view);eq(first.z,other.z);ok(!same(first.actual,other.actual));}else eq(other,null);
const prefix={};for(const f of fields){const x=first?active[f].filter(r=>ft(f,r)<first.t):active[f],y=first?withheld[f].filter(r=>ft(f,r)<first.t):withheld[f];eq(x,y,f);prefix[f]=hash(x);}
// The original 1800-second invalid control is still a valid ordinary
// behavioral trace, NOT an experimental learning result. Corrected
// withheld must preserve it through the chosen 1500-second horizon.
const baseline={};for(const f of fields.filter(x=>!['contextQueries'].includes(x))){
 const x=withheld[f].filter(r=>ft(f,r)<1500*60),y=invalidWithheld[f].filter(r=>ft(f,r)<1500*60);
 eq(x,y,'ordinary original control prefix '+f);baseline[f]=hash(x);
}
eq(invalidWithheld.contextQueries.length,0);eq(invalidWithheld.contextDecisions.length,0);
for(const d of [active,withheld]){const g=d.contextGateAudit;ok(g.called>0);ok(g['current-frame']>0);eq(g.called,(g['current-frame']??0)+(g['not-current-frame']??0));eq(g['current-frame'],(g['unresolved-model']??0)+(g['no-unresolved-model']??0));eq(g['current-candidates'],g['model-candidates']);eq(g['route-queries']??0,g['candidate-windows']??0);eq(g['route-queries']??0,d.contextQueries.length);}
const ae=active.appraisalEvents.filter(x=>!first||x.at<first.view.at),we=withheld.appraisalEvents.filter(x=>!first||x.at<first.view.at);eq(ae,we);prefix.appraisalEvents=hash(ae);
const p=prior.arms.find(x=>x.arm==='multi').sides.filter(x=>x.at<1500);eq(withheld.noveltyDecisions.length,p.length);
for(let i=0;i<p.length;i++){const x=withheld.noveltyDecisions[i],y=p[i];eq(x.t,y.t);eq(x.actor,y.actor);eq(x.z.choice.id,y.source.id);eq(x.actual,y.actual);eq(x.z.base,y.base);}
function analyze(d){
 const frames=new Map(d.recessFrames.map(f=>[key([f.actor,f.session,f.epoch,f.scene,f.at]),f])),byMenu=new Map(d.menus.map(m=>[key([m.view.actor,m.t]),m])),body=new Map(d.menuBodies.map(b=>[key([b.actor,b.t]),b])),models=new Map(),counts={},inc=k=>counts[k]=(counts[k]??0)+1,eligible=[],routes=[];
 function model(s){const k=key(s);if(!models.has(k)){let ep=null,sp=null;const m=createOwnContextRevisitInquiry(s,(_,r)=>r===ep?r:null,(_,r)=>r===sp?r:null);models.set(k,{m,experience(r){ep=r;try{return m.experience(r);}finally{ep=null;}},selection(r){sp=r;try{return m.selection(r);}finally{sp=null;}}});}return models.get(k);}
 const events=[...d.contextExperiences.map(x=>({t:x.t,k:'experience',x})),...d.contextQueries.map(x=>({t:x.t,k:'query',x})),...d.contextSelections.map(x=>({t:x.t,k:'selection',x}))].sort((a,b)=>a.t-b.t||({query:0,selection:1,experience:2}[a.k]-{query:0,selection:1,experience:2}[b.k]));
 for(const e of events){
  const x=e.x;if(e.k==='experience'){
   const r=x.record,s=x.scope;
   for(const z of [r.before,r.inside,r.after]){const f=frames.get(key([s.actor,s.session,s.epoch,s.scene,z.at]));ok(f&&f.awake);eq(f.position,z.position);eq(r.context,context(f));eq(z.ambient,ambient(f));const c=f.cues.find(v=>v.id===r.cue.id);ok(c);eq(c.position,r.cue.position);eq(appearance(c),r.cue.appearance);}
   eq(model(s).experience(r),x.result);continue;
  }
  if(e.k==='selection'){eq(model(scope(x.record)).selection(x.record),x.result);eq(x.record.action,x.record.actual);continue;}
  const m=byMenu.get(key([x.actor,x.t])),b=body.get(key([x.actor,x.t]));ok(m&&b);eq(m.view.position,x.view.position);eq(b.body,x.body);eq(x.view.body,x.body);
  const z=model(x.scope).m.query(x.query);eq(z.authority,false);for(const c of x.candidates)ok(z.candidates.some(q=>same(q,c)));
  const rank=assessContextRevisit(x.scope,x.view,(_,c)=>x.candidates.find(q=>same(q,c))??null,(_,r)=>x.view.routes.find(q=>same(q,r))??null);eq(rank,x.z);inc(rank.reason);if(x.recoveryProtected){ok(x.view.protected);ok(rank.reason!=='eligible-context-revisit');}
  for(const r of x.view.routes){inc(r.option?'native-planner-route':'no-route');if(r.option&&dist(r.option.target,r.position)<=40){inc('native-near-route');routes.push({actor:x.actor,t:x.t,id:r.id,option:r.option,existing:r.alreadyOffered,body:x.body});}}
  if(rank.reason==='eligible-context-revisit')eligible.push(x);
 }
 const g=d.contextDecisions[0];eq(eligible.length,g?1:0);eq(d.contextSelections.length,g&&d.contextArm==='active'?1:0);eq(d.contextWithheld.length,g&&d.contextArm==='withheld'?1:0);
 if(!g)return {arm:d.contextArm,counts,contexts:d.contextExperiences.length,distinctRoutes:new Set(routes.map(r=>key([r.actor,r.id]))).size,choice:null};
 eq(g.z,eligible[0].z);eq(g.actual,d.contextArm==='active'?g.z.choice.action:g.z.base.action);
 const m=byMenu.get(key([g.actor,g.t]));ok(m);eq(m.need,'understanding');eq(m.actualMatch,true);eq(m.actual,g.actual);eq(m.trace.choices[m.trace.selected].action,g.actual);
 const req=d.rows.filter(x=>x.actorId===g.actor&&x.t===g.t&&x.row.kind==='request');eq(req.length,1);const rs=d.rows.filter(x=>x.actorId===g.actor&&same(x.row.token,req[0].row.token)),dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');ok(dis);if(dis.row.admitted)eq(dis.row.normalizedRequest,g.actual);if(end)eq(end.row.request,g.actual);
 const paid=!!(dis.row.admitted&&!dis.row.threw&&end?.row.result.ok&&end.row.result.durationSeconds>0),near=!!(paid&&g.actual.type==='move'&&end.row.result.code==='ARRIVED'&&dist(end.row.end.position,g.z.choice.location)<=40);
 const visits=d.contextExperiences.filter(x=>x.actor===g.actor&&same(x.scope,g.scope)&&x.t>g.t&&x.record.cue.id===g.z.choice.id&&same(x.record.cue.position,g.z.choice.location));
 const verified=visits.filter(x=>same(x.record.context,g.z.choice.context)&&same(x.record.before.ambient,g.z.choice.ambient));
 const predictions=verified.flatMap(x=>g.z.choice.tentative.map(p=>{const i=['warmth','wind','precipitation'].indexOf(p.axis);return {at:x.record.at,axis:p.axis,expected:p.expected,actual:x.record.inside.ambient[i],correct:p.expected===x.record.inside.ambient[i],baselineCorrect:x.record.before.ambient[i]===x.record.inside.ambient[i]};}));
 return {arm:d.contextArm,counts,contexts:d.contextExperiences.length,distinctRoutes:new Set(routes.map(r=>key([r.actor,r.id]))).size,choice:g.z,actor:g.actor,t:g.t,at:g.view.at,actual:g.actual,receipt:{admitted:dis.row.admitted,paid,code:end?.row.result.code??null,duration:end?.row.result.durationSeconds??0,endpoint:end?.row.end.position??null},near,visits,verified,predictions};
}
const arms=[analyze(active),analyze(withheld)],result={checks,seed:active.site.ecologySeed,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),invalidControlParity:{fields:Object.keys(baseline).length,hash:hash(baseline)},gateAudit:{active:active.contextGateAudit,withheld:withheld.contextGateAudit},authority:'one first generic changed-context inquiry, preserve native safety and earlier ranks, no learned benefit assumed',arms};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:result.seed,prefixFields:result.prefixFields,arms:arms.map(x=>({arm:x.arm,counts:x.counts,contexts:x.contexts,distinctRoutes:x.distinctRoutes,at:x.at,actor:x.actor,near:x.near,verified:x.verified?.length,predictions:x.predictions}))}));
