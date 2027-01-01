import fs from 'node:fs';import a from 'node:assert/strict';import {looseOrigin,ownCustody} from './native-loose-port.mjs';import {deriveOwnOutputRelevance} from './derive-output-relevance.mjs';
const out=[];let checks=0;
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path)),gates=d.procedureOffers??[],origins=d.contacts.map(looseOrigin).filter(Boolean),custody=d.contacts.map(ownCustody).filter(Boolean),results=[];
 for(const o of gates){
  const s=o.scope,q={...s,at:o.at,target:o.gate.origin.output,cue:o.gate.origin.outputCue,needs:o.gate.needs},origin=origins.find(x=>x.actor===s.actor&&x.session===s.session&&x.epoch===s.epoch&&x.scene===s.scene&&x.event===o.gate.origin.event);
  a.ok(origin);checks++;
  const effects=d.chainReceipts.map(x=>x.record).map(r=>({actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene,target:r.outputTarget,cue:r.outputCue,event:r.recognitionEvent,sampledAt:r.sampledAt,observedAt:r.recognizedAt,eases:r.effect==='sustained'?['hunger','thirst','energy'].filter(k=>r[k]==='easing'):[],adverse:r.effect==='discomfort'||r.pain!=='none'}));
  const full=deriveOwnOutputRelevance(s,q,origin,custody,effects),liveGrip=new Set(o.gate.priorGrip.map(x=>x.event)),liveEffect=new Set(o.gate.priorBody.map(x=>x.event));
  const retained=deriveOwnOutputRelevance(s,q,origin,custody.filter(x=>liveGrip.has(x.event)&&x.actor===s.actor),effects.filter(x=>liveEffect.has(x.event)&&x.actor===s.actor));
  a.equal(retained.reason,'tentative-own-relevance');checks++;const r=retained.motors.find(x=>x.motor===o.gate.choice.action.type);a.ok(r);checks++;
  a.deepEqual(r.grips,o.gate.priorGrip);a.deepEqual(retained.support,o.gate.priorBody);checks+=2;
  a.equal(deriveOwnOutputRelevance({...s,actor:'another'},q,origin,custody,effects).reason,'invalid-or-no-origin');checks++;
  const noForgottenContradiction=full.reason==='tentative-own-relevance'&&full.motors.some(x=>x.motor===o.gate.choice.action.type);
  results.push({actor:s.actor,t:o.t,source:origin.source,target:origin.output,retained,full,noForgottenContradiction});
 }
 out.push({seed:d.site.ecologySeed,arm:d.procedureArm,results});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,out},null,2)+'\n');console.log(JSON.stringify({checks,out},null,2));
