import a from 'node:assert/strict';
import fs from 'node:fs';
import {createOutcomePredictor,PREDICTION_RULES} from './outcome-predictor.mjs';
import {outcomes,attest,fromStart} from './native-prediction-port.mjs';
const {c,query:q}=JSON.parse(fs.readFileSync('fixture.json')),mk=()=>createOutcomePredictor(q.actor,q.session,q.epoch,outcomes,attest);
let n=0;const check=(f)=>{f();n++;};
const m=mk(),prior=m.predict(q);a.deepEqual(prior.cueMotor.probabilities,[1/3,1/3,1/3]);
const mutate=(x,f)=>{const y=structuredClone(x);f(y);return y;};
for(const [k,val] of [['actor','other'],['session','other'],['epoch',q.epoch+1],['cue',''],['motor',''],['scene',''],['target',''],['at',NaN],['sequence',0]])check(()=>a.equal(m.predict({...q,[k]:val}),null));
for(const fn of [
 x=>x.completion.token.actor='other',x=>x.completion.token.session='other',x=>x.completion.token.epoch++,
 x=>x.completion.eventId++,x=>x.completion.result.durationSeconds=0,x=>x.liveEvent=null,
 x=>x.liveExperiment=null,x=>x.start.objects=[],x=>x.end.objects=[],x=>x.begin.start.at+=1,
 x=>x.dispatch.admitted=false,x=>x.request.targetId='object:999999',x=>x.completion.result.code='UNKNOWN'
])check(()=>{const x=mk();a.equal(x.receive(mutate(c,fn)),null);a.equal(x.inspect().length,0);});
check(()=>a.deepEqual(fromStart({actorId:c.actorId,begin:c.begin,dispatch:c.dispatch,request:c.request,start:c.start}),q)); // exact projection only
const r=m.receive(c);a(r);
const next={...q,sequence:r.sequence+1,at:r.at+1,target:'object:999999'};
check(()=>a.equal(m.receive(c),null));
check(()=>a.equal(m.predict(next).cueMotor.count,1));
check(()=>a.deepEqual(m.predict({...next,target:r.target}),prior));
check(()=>a.deepEqual(m.predict({...next,at:r.at}),prior));
check(()=>a.deepEqual(m.predict({...next,sequence:r.sequence}),prior));
check(()=>a.deepEqual(m.predict({...next,scene:'elsewhere'}),prior));
check(()=>{const p=m.predict(next);p.cueMotor.probabilities[0]=999;a.notEqual(m.predict(next).cueMotor.probabilities[0],999);});
check(()=>{const s=m.inspect();s[0].effect='forged';a.notEqual(m.inspect()[0].effect,'forged');});
check(()=>{m.close();a.equal(m.predict(next),null);a.equal(m.receive(c),null);a.equal(m.inspect().length,0);});
// Explicit synthetic trusted port fixture for structural capacity and duplicate
// target invariants; not an observation of native behavior.
const actor='test',session='s',epoch=0,cat=['a','b'];
const f=createOutcomePredictor(actor,session,epoch,cat,(_,c)=>c.proof);
function receipt(i,target='target'+i,effect='a'){
 const token={actor,session,epoch,sequence:i};
 return {completion:{token,eventId:i},request:{type:'motor',targetId:target},proof:{...token,event:i,scene:'scene',cue:'cue',motor:'motor',target,effect,startedAt:i*2,at:i*2+1,paid:1}};
}
for(let i=1;i<=70;i++)a(f.receive(receipt(i)));
check(()=>a.equal(f.inspect().length,PREDICTION_RULES.maxRecords));
check(()=>a.equal(f.inspect()[0].sequence,7));
check(()=>a.equal(f.receive(receipt(2)),null));
check(()=>a(f.receive(receipt(71,'target70','b'))));
check(()=>{const p=f.predict({...receipt(72).proof,at:200,target:'new'});a.equal(p.cueMotor.count,63);a.deepEqual(p.cueMotor.probabilities,[63/65,2/65]);});
check(()=>a.equal(f.receive(receipt(72,'new','not-a-category')),null));
check(()=>a.equal(f.receive(mutate(receipt(73),x=>x.proof.startedAt=0)),null));
check(()=>a.equal(f.receive(mutate(receipt(73),x=>x.proof.actor='other')),null));
check(()=>a.throws(()=>createOutcomePredictor(actor,session,epoch,['a','a'],()=>null)));
console.log(n+' predictor safeguards passed');
