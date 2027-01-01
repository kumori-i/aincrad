import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {looseOrigin,ownCustody,sampleReceipt,attestProcedure} from './native-loose-port.mjs';
const [shadow,withheld,active,base]=process.argv.slice(2,6).map(p=>JSON.parse(fs.readFileSync(p))),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(key(x)).digest('hex');let checks=0;
for(const j of [shadow,withheld,active,base]){a.equal(j.seconds,960);a.equal(j.site.ecologySeed,74196);a.equal(j.proofDiagnostics.length,0);a.equal(j.ecologyValidation.accepted,true);checks+=4;}
const originalKeys=Object.keys(base);
function normalize(j){for(const n of j.final){a.ok(typeof n.discovery.changeMemory.worldId==='string'&&/^[0-9a-f-]{36}$/i.test(n.discovery.changeMemory.worldId));n.discovery.changeMemory.worldId='validated-world-instance';checks++;}}
for(const j of [shadow,withheld,active,base])normalize(j);
for(const f of originalKeys){a.deepEqual(shadow[f],base[f],f);a.deepEqual(withheld[f],base[f],f);checks+=2;}
a.deepEqual(shadow.looseRecords,withheld.looseRecords);a.deepEqual(shadow.looseQueries,withheld.looseQueries);checks+=2;
a.equal(withheld.procedureOffers.length,0);a.ok(shadow.procedureOffers.length>0);a.equal(active.procedureOffers.length,1);checks+=3;
const gate=shadow.procedureOffers[0],intervention=active.procedureOffers[0];
a.equal(intervention.t,gate.t);a.equal(intervention.actor,gate.actor);a.deepEqual(intervention.gate,gate.gate);a.deepEqual(gate.actual,gate.gate.base.action);a.deepEqual(intervention.actual,gate.gate.choice.action);checks+=5;
const prefix={};
for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries']){
 const before=x=>(x.endTick??x.t??x.observedAt??x.q?.t)<gate.t,xs=shadow[f].filter(before),ys=active[f].filter(before);a.deepEqual(xs,ys,f);checks++;prefix[f]=hash(xs);
}
a.deepEqual(shadow.appraisalEvents.filter(x=>x.at<gate.at),active.appraisalEvents.filter(x=>x.at<gate.at));checks++;
const get=(j,actor,target,from)=>{
 const origins=j.contacts.map(looseOrigin).filter(Boolean),custodies=j.contacts.map(ownCustody).filter(Boolean),groups=new Map();
 for(const x of j.rows){const k=key(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
 const samples=[...groups.values()].map(sampleReceipt).filter(Boolean);
 const origin=origins.find(x=>x.actor===actor&&x.source===target&&x.started>=from);if(!origin)return {origin:null,path:null};
 const e=j.chainReceipts.map(x=>attestProcedure(x.record,origins,custodies,samples,j.rows)).filter(x=>x&&x.origin.actor===actor&&x.origin.output===origin.output&&x.feedback.effect==='sustained'&&x.feedback.hunger==='easing'&&x.feedback.energy==='easing').sort((a,b)=>a.feedback.recognizedAt-b.feedback.recognizedAt)[0];
 return {origin,path:e?{originAt:e.origin.at,custodyAt:e.custody.at,sampleAt:e.sample.at,reliefAt:e.feedback.recognizedAt,steps:[e.origin.motor,e.custody.motor,e.sample.motor],output:e.origin.output}:null};
};
function certifySupport(j,offer){
 const origins=j.contacts.map(looseOrigin).filter(Boolean),custodies=j.contacts.map(ownCustody).filter(Boolean),groups=new Map();
 for(const x of j.rows){const k=key(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
 const samples=[...groups.values()].map(sampleReceipt).filter(Boolean),proofs=j.chainReceipts.map(x=>attestProcedure(x.record,origins,custodies,samples,j.rows)).filter(Boolean);
 return offer.gate.support.map(s=>{
  const p=proofs.find(p=>p.origin.actor===offer.actor&&p.origin.session===offer.scope.session&&p.origin.epoch===offer.scope.epoch&&p.origin.scene===offer.scope.scene&&p.origin.source===s.source&&p.origin.output===s.output&&p.feedback.recognizedAt===s.at&&p.feedback.recognizedAt<offer.at&&key([p.origin.motor,p.custody.motor,p.sample.motor])===key(s.steps));
  a.ok(p,'prior support must have conservative actual path proof');a.ok(s.need.every(n=>p.feedback[n]==='easing'));checks+=2;return {source:p.origin.source,output:p.origin.output,at:p.feedback.recognizedAt,steps:s.steps};
 });
}
const support=certifySupport(shadow,gate);a.deepEqual(certifySupport(active,intervention),support);checks++;
const contact=active.contacts.find(c=>c.actorId===intervention.actor&&c.t===intervention.t&&key(c.request)===key(intervention.actual));
const selectedPhysical=contact?{request:contact.request,result:contact.completion.result,at:contact.end.elapsed,qualifiedLooseOrigin:looseOrigin(contact)}:null;
const results={shadow:get(shadow,gate.actor,gate.gate.target,gate.at),withheld:get(withheld,gate.actor,gate.gate.target,gate.at),active:get(active,gate.actor,gate.gate.target,gate.at)};
a.deepEqual(results.shadow,results.withheld);checks++;
const final=j=>j.bodySamples.filter(b=>b.t===960*60).map(b=>({actor:b.actor,body:b.body,lifecycle:b.lifecycle})),out={checks,prefixFields:Object.keys(prefix).length+1,prefixHash:hash(prefix),gate,intervention,support,selectedPhysical,results,final:{shadow:final(shadow),active:final(active)}};
fs.writeFileSync(process.argv[6],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,prefixFields:out.prefixFields,gate:gate.t,results,final:out.final},null,2));
