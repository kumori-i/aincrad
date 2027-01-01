// Exact matched single-choice experiment, no forced follow-up. All subsequent
// observations and receipt identities are independently audited, not policy input.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {nativeCapacityOpportunity} from './native-capacity-preparation-port.mjs';import {looseOrigin,ownCustody,sampleReceipt,attestProcedure} from './native-loose-port.mjs';
const [shadow,active,original]=process.argv.slice(2,5).map(p=>JSON.parse(fs.readFileSync(p)));let checks=0;
const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;},key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t;
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback'];
eq(shadow.site,active.site);eq(shadow.site,original.site);eq(shadow.plannedSeconds,1440);eq(active.plannedSeconds,1440);eq(original.plannedSeconds,1920);
eq(shadow.capacityArm,'shadow');eq(active.capacityArm,'active');for(const d of [shadow,active,original]){eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);eq(d.residueArm,'on');}
const cutoff=Math.round(shadow.seconds*60),prefix={};for(const f of fields){ok(shadow[f].every(x=>Number.isFinite(tick(x))&&tick(x)<=cutoff),f);eq(shadow[f],original[f].filter(x=>Number.isFinite(tick(x))&&tick(x)<=cutoff),'shadow '+f);prefix[f]=hash(shadow[f]);}
eq(shadow.appraisalEvents,original.appraisalEvents.filter(x=>x.at<=shadow.seconds+1e-8));prefix.appraisalEvents=hash(shadow.appraisalEvents);
const base={shadowPrefixFields:Object.keys(prefix).length,shadowPrefixHash:hash(prefix),seed:shadow.site.ecologySeed,seconds:active.seconds};
eq(shadow.capacityOffers.length,active.capacityOffers.length,'single gate availability');ok(shadow.capacityOffers.length<=1);
if(!shadow.capacityOffers.length){for(const f of fields)eq(shadow[f],active[f],f);eq(shadow.appraisalEvents,active.appraisalEvents);const out={checks,...base,result:'no-genuine-opportunity'};fs.writeFileSync(process.argv[5],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));process.exit(0);}
const q=shadow.capacityOffers[0],z=active.capacityOffers[0],strip=({arm,actual,...x})=>x;eq(strip(q),strip(z),'identical prospective private evidence');
eq(q.actual,q.offer.base.action);eq(z.actual,z.offer.choice.action);eq(z.offer.reason,'eligible');eq(z.actual.type,'release');const t=q.t,actor=q.actor,source=q.offer.target.id,body=q.body,prev={};
for(const f of fields){const x=shadow[f].filter(x=>Number.isFinite(tick(x))&&tick(x)<t);eq(x,active[f].filter(x=>Number.isFinite(tick(x))&&tick(x)<t),'pre-choice '+f);prev[f]=hash(x);}
const sm=shadow.menus.find(m=>m.t===t&&m.view.actor===actor),am=active.menus.find(m=>m.t===t&&m.view.actor===actor);ok(sm&&am);
eq(sm.view,am.view);eq(sm.trace.choices,am.trace.choices);eq(sm.trace.selected,0);eq(am.trace.selected,z.offer.index);eq(sm.actual,q.actual);eq(am.actual,z.actual);eq(sm.need,'understanding');eq(am.need,'understanding');
eq(shadow.appraisalEvents.filter(e=>e.at<sm.at),active.appraisalEvents.filter(e=>e.at<sm.at));
const recompute=nativeCapacityOpportunity(q.scope,sm,body,'AWAKE',q.prior,shadow.menus,shadow.decisions,shadow.rows);eq(recompute,q.offer,'exact prospective portable composition');
function paid(d,m){
 const dispatch=d.rows.find(x=>x.actorId===m.view.actor&&x.t===m.t&&x.row.kind==='dispatch-return'&&key(x.row.normalizedRequest)===key(m.actual));if(!dispatch)return null;
 const rs=d.rows.filter(x=>key(x.row.token)===key(dispatch.row.token)),req=rs.find(x=>x.row.kind==='request'),end=rs.find(x=>x.row.kind==='completion');
 if(!req||!end||!dispatch.row.admitted||dispatch.row.threw||!(end.row.result.durationSeconds>0))return null;
 eq(end.row.request,m.actual);eq(req.row.start.at,m.at);eq(req.row.token.epoch,m.view.epoch);ok(end.t>m.t);return {token:dispatch.row.token,t:end.t,result:end.row.result,at:end.row.end.at,event:end.row.eventId};
}
const release=paid(active,am),control=paid(shadow,sm);ok(release?.result.ok&&release.result.code==='object_released');ok(control);
function follow(d,receipt){const ms=d.menus.filter(m=>m.view.actor===actor&&m.view.epoch===q.scope.epoch&&m.view.scene===q.scope.scene&&m.t>receipt.t),next=ms[0]??null;
 const opened=next?next.trace.choices.filter(c=>c.action.targetId===source&&['grasp','pull','catch'].includes(c.action.type)).map(c=>c.action.type):[];
 const intervening=d.decisions.filter(x=>x.actor===actor&&x.epoch===q.scope.epoch&&x.t>receipt.t&&x.t<(next?.t??Infinity));
 const steps=ms.filter(m=>m.at<=sm.at+180&&m.actual.targetId===source).map(m=>({t:m.t,at:m.at,action:m.actual,paid:paid(d,m)}));
 const origins=d.contacts.map(looseOrigin).filter(Boolean),custody=d.contacts.map(ownCustody).filter(Boolean),samples=new Map();for(const rr of d.rows){const k=key(rr.row.token);if(!samples.has(k))samples.set(k,[]);samples.get(k).push(rr);}const paidSamples=[...samples.values()].map(sampleReceipt).filter(Boolean);
 const ownOrigin=origins.filter(o=>o.actor===actor&&o.session===q.scope.session&&o.epoch===q.scope.epoch&&o.source===source&&o.at>sm.at&&o.at<=sm.at+180);
 const actualBody=d.chainReceipts.filter(x=>x.record.actor===actor&&x.record.session===q.scope.session&&x.record.epoch===q.scope.epoch&&x.record.recognizedAt>sm.at&&x.record.acquiredAt>sm.at&&x.record.sampledAt>sm.at&&x.record.sourceTarget===source).flatMap(x=>{const p=attestProcedure(x.record,origins,custody,paidSamples,d.rows);return p?[x.record]:[];});
 const nextReceipt=next?d.rows.filter(x=>x.actorId===actor&&x.t>=next.t&&x.row.kind==='completion'&&key(x.row.request)===key(next.actual)).find(x=>{const req=d.rows.find(y=>y.row.kind==='request'&&key(y.row.token)===key(x.row.token));return req?.t===next.t;}):null;
 const allBody=d.authenticBodyFeedback.filter(x=>x.actor===actor&&x.t>t&&x.t<=t+180*60&&x.authentic).map(x=>({t:x.t,feedback:x.feedback}));const last=d.bodySamples.filter(x=>x.actor===actor).at(-1)?.body;
 return {next:next?{t:next.t,at:next.at,inventory:next.view.inventory,visible:next.view.objects.some(o=>o.id===source&&o.count>0),opened,actual:next.actual,receipt:nextReceipt?.row??null}:null,intervening,steps,origins:ownOrigin,actualBody,allBody,last};
}
const activeAfter=follow(active,release),controlAfter=follow(shadow,control);
const removed=am.view.inventory.filter(id=>!activeAfter.next?.inventory.includes(id)),added=activeAfter.next?.inventory.filter(id=>!am.view.inventory.includes(id))??[];
const exactCapacity=activeAfter.next&&activeAfter.intervening.length===0&&removed.length===1&&removed[0]===z.actual.targetId&&!added.length&&activeAfter.next.inventory.length===am.view.inventory.length-1;
const predicted=z.offer.paths.map(p=>p.openedMotor),actualOpened=activeAfter.next?.opened.filter(m=>predicted.includes(m))??[];
const controlBlocked=controlAfter.next&&controlAfter.intervening.length===0&&key(controlAfter.next.inventory)===key(sm.view.inventory)&&controlAfter.next.visible&&controlAfter.next.opened.length===0;
const result={checks,...base,preChoiceFields:Object.keys(prev).length+1,preChoiceHash:hash(prev),gate:{t,at:sm.at,actor,source,body,choice:z.actual,control:q.actual,offer:z.offer},release,control,exactCapacity,actualOpened,controlBlocked,activeAfter,controlAfter,result:exactCapacity&&actualOpened.length&&controlBlocked?'causal-capacity-and-new-offer':exactCapacity&&actualOpened.length?'paid-release-and-new-offer-unmatched':'paid-release-only'};
fs.writeFileSync(process.argv[5],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,result:result.result,gate:{t,at:sm.at,actor,source},release,control,exactCapacity,actualOpened,controlBlocked,activeNext:activeAfter.next,controlNext:controlAfter.next,activeSteps:activeAfter.steps,controlSteps:controlAfter.steps,activeVerifiedBody:activeAfter.actualBody,controlVerifiedBody:controlAfter.actualBody},null,2));
