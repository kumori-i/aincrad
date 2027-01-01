import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './fresh/native-prediction-port.mjs';import {validatePaidReceipt} from './fresh/paid-receipt.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),s=read('ambient-selection.json'),w=read('fresh/seeded-ambient-shadow-1.json'),j=read('fresh/seeded-ambient-active-1.json');a(s);let checks=1;
a.deepEqual(j.site,w.site);a.equal(j.seconds,w.seconds);a.equal(j.proofDiagnostics.length,0);a(j.proposals.every(p=>p.selected===0));checks+=4;
const prior={},before=x=>(x.endTick??x.t??x.observedAt??x.q?.t)<s.t;
for(const f of ['decisions','rows','contacts','bodySamples','frames','chainReceipts','ambientRecords']){const x=w[f].filter(before);a.deepEqual(j[f].filter(before),x,f);prior[f]=hash(x);checks++;}
const gates=j.ambientOffers.filter(x=>x.activated);a.equal(gates.length,1);a.equal(gates[0].t,s.t);a.equal(gates[0].actor,s.actor);a.equal(j.ambientActivated,true);checks+=4;
let i=0;while(i<Math.min(j.decisions.length,w.decisions.length)&&same(j.decisions[i],w.decisions[i]))i++;
const source=s.proposal.prior[0].source,describe=r=>{
 const gate=r.decisions.find(d=>d.t===s.t&&d.actor===s.actor),route=r.moves.find(m=>m.entry?.t===s.t&&m.entry?.view?.actor===s.actor);
 const d=r.decisions.find(x=>x.actor===s.actor&&x.t>=s.t&&x.action.targetId===source&&['inspect_object','pull','grasp','strike','catch'].includes(x.action.type));
 const c=d&&r.contacts.find(c=>c.actorId===s.actor&&c.t===d.t),physical=c&&attest(s.actor,c);
 const chains=r.chainReceipts.filter(x=>x.record.actor===s.actor&&x.record.sourceTarget===source&&x.record.acquiredAt>=s.at);
 const actualContact=r.contacts.find(c=>c.actorId===s.actor&&c.t===s.t),paid=actualContact&&validatePaidReceipt(s.actor,actualContact);return {gate,immediate:{physical:actualContact&&attest(s.actor,actualContact)?.effect||'unknown',paid:paid?.ok?paid.clock:null,result:actualContact?.completion.result??null},route:route?.outcome??null,firstContact:d??null,physical:physical?.effect??'unknown',chains:chains.map(x=>x.record),final:r.bodySamples.filter(x=>x.t===480*60).map(x=>({actor:x.actor,body:x.body}))};
};
const out={checks,selection:s,prior,first:{index:i,shadow:w.decisions[i]??null,active:j.decisions[i]??null},shadow:describe(w),active:describe(j)};
fs.writeFileSync('ambient-live-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,first:out.first,shadow:{gate:out.shadow.gate,immediate:out.shadow.immediate,firstContact:out.shadow.firstContact,physical:out.shadow.physical,chains:out.shadow.chains.length},active:{gate:out.active.gate,immediate:out.active.immediate,firstContact:out.active.firstContact,physical:out.active.physical,chains:out.active.chains.length}},null,2));
