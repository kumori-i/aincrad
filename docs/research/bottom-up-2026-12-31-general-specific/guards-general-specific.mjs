import assert from 'node:assert/strict';
import {createGeneralSpecificPredictor,GENERAL_SPECIFIC_RULES} from './general-specific.mjs';
import {createOutcomePredictor} from './outcome-predictor.mjs';
const actor='test',session='session',epoch=0,cats=['a','b','c'],attest=(_,c)=>c.proof;
const make=()=>createGeneralSpecificPredictor(actor,session,epoch,cats,attest);
const g=make(),baseline=createOutcomePredictor(actor,session,epoch,cats,attest);
const q={actor,session,epoch,scene:'scene',cue:'specific',motor:'touch',target:'new',sequence:99,at:200};
const r=(i,target,cue,effect,motor='touch',scene='scene')=>{
 const token={actor,session,epoch,sequence:i};
 return {request:{type:motor,targetId:target},completion:{token,eventId:i},proof:{...token,event:i,target,cue,motor,scene,at:i*2+1,startedAt:i*2,paid:1,effect}};
};
let n=0;const check=f=>{f();n++;};
function receive(c){assert.deepEqual(g.receive(c),baseline.receive(c));}
function parity(query=q){const {fallback,hierarchical,...rest}=g.predict(query);assert.deepEqual(rest,baseline.predict(query));return {fallback,hierarchical,...rest};}
check(()=>assert.deepEqual(parity().hierarchical.probabilities,[1/3,1/3,1/3]));
receive(r(1,'target1','other','a'));receive(r(2,'target2','other','a'));
check(()=>assert.deepEqual(parity().hierarchical.probabilities,[3/5,1/5,1/5]));
check(()=>assert.deepEqual(parity().fallback,baseline.predict(q).motor));
receive(r(3,'target1','specific','b')); // prior on same target must not double count
check(()=>{const p=parity().hierarchical;assert.deepEqual(p.specificEvents,[3]);assert.deepEqual(p.otherEvents,[2]);assert.deepEqual(p.probabilities,[.375,.4375,.1875]);});
receive(r(4,'target1','specific','c'));
check(()=>{const p=parity().hierarchical;assert.deepEqual(p.specificEvents,[4]);assert.deepEqual(p.otherEvents,[2]);assert.deepEqual(p.probabilities,[.375,.1875,.4375]);});
receive(r(5,'target2','other','c'));
check(()=>{const p=parity().hierarchical;assert.deepEqual(p.otherEvents,[5]);assert.deepEqual(p.probabilities,[.1875,.1875,.625]);});
receive(r(6,'target3','specific','b','different'));
receive(r(7,'target4','specific','b','touch','elsewhere'));
check(()=>assert.deepEqual(parity().hierarchical.specificEvents,[4]));
check(()=>assert.deepEqual(parity({...q,target:'target1'}).hierarchical.specificEvents,[]));
check(()=>assert.deepEqual(parity({...q,at:7}).hierarchical.specificEvents,[]));
check(()=>assert.deepEqual(parity({...q,sequence:3}).hierarchical.specificEvents,[]));
for(const [k,v] of [['actor','other'],['session','other'],['epoch',1],['cue',''],['motor',''],['at',Infinity],['sequence',0]])check(()=>assert.equal(g.predict({...q,[k]:v}),null));
check(()=>assert.equal(g.receive(r(1,'target1','other','a')),null));
check(()=>assert.equal(g.receive(r(8,'target8','other','unknown')),null));
check(()=>{const p=g.predict(q);p.hierarchical.probabilities[0]=99;p.hierarchical.otherEvents.push(999);assert.notEqual(g.predict(q).hierarchical.probabilities[0],99);assert(!g.predict(q).hierarchical.otherEvents.includes(999));});
check(()=>{const z=g.inspect();z[0].effect='b';assert.equal(g.inspect()[0].effect,'a');});
for(let i=8;i<80;i++)receive(r(i,'target'+i,'other','a'));
check(()=>assert.equal(g.inspect().length,64));
check(()=>assert.deepEqual(g.predict({...q,sequence:100,at:500}).hierarchical.specificEvents,[]));
check(()=>assert.deepEqual(g.predict({...q,sequence:100,at:500}).hierarchical.probabilities,g.predict({...q,sequence:100,at:500}).motor.probabilities));
check(()=>{g.close();assert.equal(g.predict(q),null);assert.equal(g.receive(r(80,'t','other','a')),null);assert.equal(g.inspect().length,0);});
check(()=>assert.equal(GENERAL_SPECIFIC_RULES.priorMass,3));
console.log(n+' general-to-specific safeguards passed');
