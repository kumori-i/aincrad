// Exercise actual verified native contacts from the separately reproduced
// calibrated joint run. Mutations are synthetic adversarial guards, not
// extra behavioral evidence.
import fs from 'node:fs';import a from 'node:assert/strict';import {fromStart} from './native-prediction-port.mjs';import {createGeneralSpecificPredictor} from './general-specific.mjs';import {attestCustodyConsequence as attest,CUSTODY_EFFECTS as E} from './native-own-custody-consequence.mjs';
const d=JSON.parse(fs.readFileSync(process.argv[2]));let n=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);n++},ok=(x,m)=>{a.ok(x,m);n++};
eq(d.proofDiagnostics.length,0);
const records=d.contacts.map(c=>({c,e:attest(c.actorId,c),s:attest(c.actorId,c,{coarseOutput:false})}));
const extra=records.find(x=>x.e?.provenance==='separate-new-visible-custody'&&!x.s),strictPos=records.find(x=>x.s?.effect===E[0]),strictNeg=records.find(x=>x.s?.effect===E[1]);
ok(extra&&strictPos&&strictNeg);
eq(extra.e.effect,E[0]);eq(extra.e.strictPhysicalEffect,null);eq(extra.s,null);eq(strictPos.s,strictPos.e);eq(strictNeg.s,strictNeg.e);
for(const x0 of [extra,strictPos,strictNeg]){
 const {c,e}=x0;eq(attest('other',c),null);
 const bad=f=>{let x=structuredClone(c);f(x);eq(attest(c.actorId,x),null);};
 bad(x=>x.completion.token.epoch++);bad(x=>x.dispatch.admitted=false);bad(x=>x.completion.result.durationSeconds=0);bad(x=>x.liveEvent.id++);bad(x=>x.end.position.x++);bad(x=>x.end.inventory.push('object:999999999'));
 bad(x=>x.start.objects=x.start.objects.filter(o=>o.id!==c.request.targetId));
 if(e.output)bad(x=>x.end.inventory=x.end.inventory.filter(id=>id!==e.output));
 const p=createGeneralSpecificPredictor(e.actor,e.session,e.epoch,E,(a,r)=>attest(a,r));
 const start=fromStart({actorId:c.actorId,begin:c.begin,dispatch:c.dispatch,request:c.request,start:c.start});ok(start);
 const q={...start,target:'object:987654321',at:e.at+1,sequence:e.sequence+1};
 eq(p.predict(q).hierarchical.probabilities,[.5,.5]);eq(p.receive(c),e);eq(p.receive(c),null);eq(p.inspect().length,1);
 eq(p.predict({...q,target:e.target}).hierarchical.probabilities,[.5,.5]);eq(p.predict({...q,actor:'other'}),null);eq(p.predict({...q,at:e.at}).hierarchical.probabilities,[.5,.5]);eq(p.predict({...q,sequence:e.sequence}).hierarchical.probabilities,[.5,.5]);
 ok(p.predict(q).hierarchical.probabilities[E.indexOf(e.effect)]>.5);p.close();eq(p.predict(q),null);
}
console.log(n+' exact native custody-consequence, independent-scope and pre-outcome forecast guards passed');
