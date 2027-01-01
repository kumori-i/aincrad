// Fresh matched broad visual observation, actual optional route arbitration,
// and exact later actor-owned contacts/body feedback on the same identity.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createVisibleLocationFamiliarity} from './visible-location-familiarity.mjs';import {assessSpatialNovelty} from './spatial-novelty-arbitration.mjs';import {attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const key=JSON.stringify,same=(x,y)=>key(x)===key(y),hash=x=>createHash('sha256').update(key(x)).digest('hex'),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t,ft=(f,x)=>f==='bindingReports'?x.h.t:tick(x),scope=f=>({actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene}),appearance=o=>[o.appearance.shape,o.appearance.texture,o.appearance.color],point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);let checks=0;
const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const [active,withheld]=process.argv.slice(3,5).map(f=>JSON.parse(fs.readFileSync(f)));eq(active.site,withheld.site);eq(active.noveltyArm,'active');eq(withheld.noveltyArm,'withheld');for(const d of [active,withheld]){eq(d.plannedSeconds,900);eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);eq(d.needArm,'withheld');eq(d.sampleArm,'multi');eq(d.locationFrames.length,d.frames.length);ok(d.noveltyDecisions.length<=1);}
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries','locationFrames','spatialQueries','spatialRoutes','noveltyQueries'];
const first=active.noveltyDecisions[0]??null,other=withheld.noveltyDecisions[0]??null;
if(first){ok(other);eq(first.t,other.t);eq(first.actor,other.actor);eq(first.v,other.v);eq(first.z,other.z);ok(!same(first.actual,other.actual));}else eq(other,null);
const prefix={};for(const f of fields){const x=first?active[f].filter(r=>ft(f,r)<first.t):active[f],y=first?withheld[f].filter(r=>ft(f,r)<first.t):withheld[f];eq(x,y,f);prefix[f]=hash(x);}const x=active.appraisalEvents.filter(e=>!first||e.at<first.v.at),y=withheld.appraisalEvents.filter(e=>!first||e.at<first.v.at);eq(x,y);prefix.appraisalEvents=hash(x);
function verifyLaterChain(d,r){
 const c=d.contacts.find(c=>c.actorId===r.actor&&c.completion.token.session===r.session&&c.completion.token.epoch===r.epoch&&c.completion.eventId===r.firstEvent);
 const p=c?classifyTypedOutcome(r.actor,c):null,own=c?attest(r.actor,c):null,output=p?.effect==='custody-acquired'?p?.evidence.sourceAfter:p?.effect==='material-detached'?p?.evidence.successor:null;
 if(!p?.ok||!own||!output)return false;
 eq(own.target,r.sourceTarget);eq(own.cue,r.sourceCue);eq(own.motor,r.firstMotor);eq(own.at,r.acquiredAt);eq(output.id,r.outputTarget);eq(cue(output),r.outputCue);
 const e=d.rows.find(x=>x.actorId===r.actor&&x.row.kind==='completion'&&x.row.token.session===r.session&&x.row.token.epoch===r.epoch&&x.row.eventId===r.secondEvent);if(!e)return false;
 const rs=d.rows.filter(x=>x.actorId===r.actor&&same(x.row.token,e.row.token)),dis=rs.find(x=>x.row.kind==='dispatch-return'),req=rs.find(x=>x.row.kind==='request');
 if(!req||!dis?.row.admitted||dis.row.threw||!e.row.result?.ok||e.row.request.type!=='sample'||e.row.result.code!=='SWALLOWED'||e.row.result.durationSeconds<=0||e.row.request.targetId!==r.outputTarget||e.row.result.ingestionId!==r.ingestionId)return false;
 eq(dis.row.normalizedRequest,e.row.request);eq(e.row.end.at,r.sampledAt);
 const transfer=d.digestiveTransfers.filter(x=>x.t===e.t&&x.event.actorId===r.actor&&x.event.target===r.outputTarget&&x.event.ingestion?.ingestionId===r.ingestionId&&x.event.ingestion.ok&&x.event.portion.massGrams>0);
 const f=d.authenticBodyFeedback.filter(x=>x.actor===r.actor&&x.epoch===r.epoch&&x.authentic&&x.feedback.id===r.feedbackId&&x.feedback.ingestionId===r.ingestionId&&x.feedback.actionId===r.secondEvent&&x.feedback.at===r.recognizedAt);
 if(transfer.length!==1||f.length!==1)return false;
 for(const k of ['effect','hunger','energy','thirst','pain'])eq(f[0].feedback[k],r[k]);ok(r.recognizedAt>r.sampledAt);return true;
}
function analyze(d){
 const models=new Map(),framesByActor=new Map(),baseFrames=new Map(d.frames.map(f=>[key([f.actor,f.t]),f])),menus=new Map(d.menus.map(m=>[key([m.view.actor,m.t]),m])),routes=new Map(d.spatialRoutes.map(r=>[key([r.actor,r.t]),r])),counts={},inc=k=>counts[k]=(counts[k]??0)+1,shapes=new Set(),eligible=[];
 const events=[...d.locationFrames.map(x=>({t:x.t,kind:'seen',x})),...d.noveltyQueries.map(x=>({t:x.t,kind:'query',x}))].sort((a,b)=>a.t-b.t||(a.kind==='query'?-1:1));
 for(const e of events){
  const x=e.x,actor=x.actor;
  if(e.kind==='seen'){
   const f=baseFrames.get(key([actor,x.t]));ok(f);eq(f.at,x.at);eq(f.position,x.position);eq(f.awake,x.awake);eq(f.scene,x.scene);
   if(f.peer){const objects=x.cues.filter(c=>!c.id.startsWith('recess:'));for(const c of objects){ok(f.objects.some(o=>o.id===c.id&&o.motion==='still'&&same(o.position,c.position)&&same(appearance(o),appearance(c))));}}
   if(!x.session)continue;const s=scope(x),k=key(s),old=models.get(actor);
   if(!old||old.k!==k){old?.m.close();models.set(actor,{k,m:createVisibleLocationFamiliarity(s)});}
   models.get(actor).m.receive(x);framesByActor.set(actor,x);continue;
  }
  const m=menus.get(key([actor,x.t])),r=routes.get(key([actor,x.t])),f=framesByActor.get(actor);ok(m&&r&&f);eq(x.v.candidates,r.candidates);eq(x.v.routes,r.result);eq(f.t,r.frameTick);eq(f.position,r.position);eq(f.body,r.body);eq(m.view.position,r.position);eq(scope(f),x.scope);
  const q=models.get(actor).m.query({...x.scope,t:x.t,at:x.v.at,position:r.position});eq(q.authority,false);
  for(const c of x.v.candidates){
   ok(q.candidates.some(z=>same(z,c)));ok(c.lastSeenAt<x.v.at);eq(c.authority,false);shapes.add(key(c.appearance));
   if(!c.id.startsWith('recess:')){
    ok(m.view.objects.some(o=>o.id===c.id&&o.motion==='still'&&!m.view.inventory.includes(o.id)&&same(o.position,c.position)&&same(appearance(o),c.appearance)));
    ok(!d.contacts.some(a=>a.actorId===actor&&a.endTick<x.t&&a.completion.token.session===x.scope.session&&a.completion.token.epoch===x.scope.epoch&&a.start.scene===x.scope.scene&&a.completion.result.durationSeconds>0&&a.request.targetId===c.id));inc('physical-object-candidate');
   }else inc('structural-cue-candidate');
  }
  const z=assessSpatialNovelty(x.scope,x.v,(_,r)=>x.v.routes.find(a=>same(a,r))??null);eq(z,x.z);eq(z.authority,false);inc(z.reason);
  if(z.reason==='eligible')eligible.push(x);
 }
 const g=d.noveltyDecisions[0];eq(eligible.length,g?1:0);
 if(!g)return {arm:d.noveltyArm,counts,appearanceForms:[...shapes],choice:null};
 const m=menus.get(key([g.actor,g.t]));eq(g.z,eligible[0].z);eq(m.actual,g.actual);eq(m.actualMatch,true);eq(m.trace.choices[m.trace.selected].action,g.actual);eq(g.actual,d.noveltyArm==='active'?g.z.choice.action:g.z.base.action);
 const c=g.v.candidates.find(x=>x.id===g.z.choice.id);ok(c);const req=d.rows.filter(r=>r.actorId===g.actor&&r.t===g.t&&r.row.kind==='request');eq(req.length,1);const rs=d.rows.filter(r=>r.actorId===g.actor&&same(r.row.token,req[0].row.token)),dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');ok(dis);if(dis.row.admitted)eq(dis.row.normalizedRequest,g.actual);if(end)eq(end.row.request,g.actual);
 const paid=!!(dis.row.admitted&&!dis.row.threw&&end?.row.result?.ok&&end.row.result.durationSeconds>0),actualNear=!!(paid&&g.actual.type==='move'&&end.row.result.code==='ARRIVED'&&point(end.row.end.position)&&dist(end.row.end.position,c.position)<=40);
 const near=d.locationFrames.find(f=>f.actor===g.actor&&f.session===g.scope.session&&f.epoch===g.scope.epoch&&f.scene===g.scope.scene&&f.at>g.v.at&&f.awake&&dist(f.position,c.position)<=40&&f.cues.some(z=>z.id===c.id&&same(z.position,c.position)));
 const priorContacts=d.contacts.filter(r=>r.actorId===g.actor&&r.endTick<g.t&&r.completion.token.session===g.scope.session&&r.completion.token.epoch===g.scope.epoch&&r.request.targetId===c.id&&r.completion.result.durationSeconds>0);eq(priorContacts.length,0);
 const laterContacts=d.contacts.filter(r=>r.actorId===g.actor&&r.t>g.t&&r.completion.token.session===g.scope.session&&r.completion.token.epoch===g.scope.epoch&&r.request.targetId===c.id).map(r=>({at:r.start.elapsed,endAt:r.end.elapsed,motor:r.request.type,paid:r.completion.result.durationSeconds??0,code:r.completion.result.code,verified:attest(g.actor,r)}));
 const ownChains=d.chainReceipts.filter(r=>r.record.actor===g.actor&&r.record.session===g.scope.session&&r.record.epoch===g.scope.epoch&&r.record.sourceTarget===c.id&&r.record.acquiredAt>g.v.at&&verifyLaterChain(d,r.record)).map(x=>x.record);
 const localRecords=d.recessTransitions.filter(r=>r.actor===g.actor&&r.session===g.scope.session&&r.epoch===g.scope.epoch&&r.cue.id===c.id&&r.t>g.t);
 return {arm:d.noveltyArm,counts,appearanceForms:[...shapes],choice:g.z,actor:g.actor,t:g.t,at:g.v.at,candidate:c,actual:g.actual,receipt:{admitted:dis.row.admitted,paid,code:end?.row.result.code??null,duration:end?.row.result.durationSeconds??0,endpoint:end?.row.end.position??null},actualNear,visibleNearAt:near?.at??null,laterContacts,ownChains,localRecords};
}
const arms=[analyze(active),analyze(withheld)],result={checks,seed:active.site.ecologySeed,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),authority:'one first optional native broad visual novelty choice; no supplied semantic category or bodily effect',arms};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:result.seed,prefixFields:result.prefixFields,arms:arms.map(x=>({arm:x.arm,forms:x.appearanceForms.length,counts:x.counts,at:x.at,candidate:x.candidate?.appearance,near:x.actualNear,visibleNearAt:x.visibleNearAt,contact:x.laterContacts?.length,chains:x.ownChains?.length,records:x.localRecords?.length,code:x.receipt?.code}))}));
