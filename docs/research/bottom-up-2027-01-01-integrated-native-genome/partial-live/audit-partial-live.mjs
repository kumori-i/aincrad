import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './fresh/native-prediction-port.mjs';import {validatePaidReceipt} from './fresh/paid-receipt.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),p=read('partial-shadow-results.json'),s=read('partial-selection.json'),w=read('fresh/'+p.panel+'-partial-shadow-'+p.i+'.json'),j=read('fresh/'+p.panel+'-partial-active-'+p.i+'.json');a(s);let checks=1;
a.deepEqual(j.site,w.site);a.equal(j.seconds,w.seconds);a.equal(j.proofDiagnostics.length,0);a(j.proposals.every(x=>x.selected===0));checks+=4;
const prior={},before=x=>(x.endTick??x.t??x.observedAt??x.q?.t)<s.t;for(const f of ['decisions','rows','contacts','bodySamples','frames','chainReceipts','proposals']){const x=w[f].filter(before);a.deepEqual(j[f].filter(before),x,f);prior[f]=hash(x);checks++;}
const gates=j.partialOffers.filter(x=>x.activated);a.equal(gates.length,1);a.equal(gates[0].t,s.t);a.equal(gates[0].actor,s.actor);a.equal(j.partialActivated,true);checks+=4;
let i=0;while(i<Math.min(j.decisions.length,w.decisions.length)&&same(j.decisions[i],w.decisions[i]))i++;
const source=s.proposal.choice.action.targetId,motor=s.proposal.choice.action.type,describe=r=>{
 const gate=r.decisions.find(d=>d.t===s.t&&d.actor===s.actor),c=r.contacts.find(c=>c.actorId===s.actor&&c.t===s.t),paid=c&&validatePaidReceipt(s.actor,c),physical=c&&attest(s.actor,c);
 const trials=r.contacts.filter(c=>c.actorId===s.actor&&c.t>=s.t&&c.request.targetId===source&&c.request.type===motor).map(c=>({t:c.t,at:c.start.elapsed,completion:c.completion,proof:attest(s.actor,c)}));
 const chains=r.chainReceipts.filter(x=>x.record.actor===s.actor&&x.record.sourceTarget===source&&x.record.acquiredAt>=s.at).map(x=>x.record);
 return {gate,immediate:{physical:physical?.effect??'unknown',paid:paid?.ok?paid.clock:null,result:c?.completion.result??null},trials,chains,final:r.bodySamples.filter(x=>x.t===r.seconds*60).map(x=>({actor:x.actor,body:x.body}))};
};
const out={checks,selection:s,prior,first:{index:i,shadow:w.decisions[i]??null,active:j.decisions[i]??null},shadow:describe(w),active:describe(j)};
fs.writeFileSync('partial-live-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,first:out.first,shadow:{gate:out.shadow.gate,immediate:out.shadow.immediate,firstTrial:out.shadow.trials[0],chains:out.shadow.chains.length},active:{gate:out.active.gate,immediate:out.active.immediate,firstTrial:out.active.trials[0],chains:out.active.chains.length}},null,2));
