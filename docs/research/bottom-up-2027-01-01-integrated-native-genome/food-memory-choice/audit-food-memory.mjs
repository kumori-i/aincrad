import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './fresh/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const s=read('food-selection.json'),w=read('fresh/seeded-food-memory-shadow-0.json'),j=read('fresh/seeded-food-memory-withheld-0.json');a(s);let checks=1;
a.deepEqual(j.site,w.site);a.equal(j.seconds,w.seconds);a.equal(j.proofDiagnostics.length,0);a(j.proposals.every(x=>x.selected===0));checks+=4;
const prior={},before=x=>(x.endTick??x.t??x.observedAt??x.q?.t)<s.t;
for(const f of ['decisions','rows','contacts','bodySamples','frames','chainReceipts','proposals']){const z=w[f].filter(before);a.deepEqual(j[f].filter(before),z,f+' prior');prior[f]=hash(z);checks++;}
const gates=j.foodProbes.filter(p=>p.t===s.t&&p.actor===s.actor);
a(gates.some(p=>p.kind===s.kind&&p.candidates.some(c=>c.id===s.techniqueId)));checks++;
for(const p of j.foodProbes){
 const should=p.t===s.t&&p.actor===s.actor;
 a.deepEqual(p.returnedIds,p.candidates.filter(c=>!should||c.id!==s.techniqueId).map(c=>c.id));checks++;
 if(should){a(p.storedTechniqueIds.includes(s.techniqueId));checks++;}
}
a.equal(j.withheldCalls,gates.filter(p=>p.candidates.some(c=>c.id===s.techniqueId)).length);checks++;
const gateW=w.decisions.find(d=>d.t===s.t&&d.actor===s.actor),gateJ=j.decisions.find(d=>d.t===s.t&&d.actor===s.actor);a(gateW&&gateJ);checks++;
let i=0;while(i<Math.min(j.decisions.length,w.decisions.length)&&same(j.decisions[i],w.decisions[i]))i++;
const first={shadow:w.decisions[i]??null,withheld:j.decisions[i]??null,index:i};
const describe=(r,d)=>{const c=r.contacts.find(x=>x.t===d.t&&x.actorId===d.actor);return {decision:d,physical:c&&attest(d.actor,c)?.effect||'unknown',completion:c?.completion??null,probes:r.foodProbes.filter(p=>p.t===d.t&&p.actor===d.actor)};};
const later=r=>r.decisions.filter(d=>d.actor===s.actor&&d.t>=s.t&&d.need==='food'&&d.action.type==='pull'&&d.action.targetId===s.sourceTarget).map(d=>{
 const c=r.contacts.find(c=>c.t===d.t&&c.actorId===d.actor),p=c&&attest(d.actor,c),output=c?.completion.result.materialId;
 const sample=r.decisions.find(z=>z.actor===d.actor&&z.t>d.t&&z.action.type==='sample'&&z.action.targetId===output),feedback=r.chainReceipts.filter(x=>x.record.actor===d.actor&&x.record.firstEvent===c?.completion.eventId&&x.record.outputTarget===output);
 return {decision:d,physical:p?.effect??'unknown',output:output??null,sample:sample??null,feedback:feedback.map(x=>x.record)};
});
const out={checks,selection:s,prior,first,gate:{shadow:describe(w,gateW),withheld:describe(j,gateJ)},later:{shadow:later(w),withheld:later(j)},final:{shadow:w.bodySamples.filter(x=>x.t===480*60).map(x=>({actor:x.actor,body:x.body})),withheld:j.bodySamples.filter(x=>x.t===480*60).map(x=>({actor:x.actor,body:x.body}))}};
fs.writeFileSync('food-memory-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,first,gate:{shadow:gateW,withheld:gateJ},later:{shadow:out.later.shadow.map(x=>({t:x.decision.t,physical:x.physical,sampled:!!x.sample,feedback:x.feedback.length})),withheld:out.later.withheld.map(x=>({t:x.decision.t,physical:x.physical,sampled:!!x.sample,feedback:x.feedback.length}))}},null,2));
