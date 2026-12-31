import fs from 'node:fs';import a from 'node:assert/strict';
import {createLifetimeLearner,LIFETIME_RULES} from './lifetime-learner.mjs';
import {attest} from './native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),j=read('../fresh/shadow-0.json'),T=4580,actor='aster',idx=j.menus.findIndex(m=>m.t===T&&m.view.actor===actor),entry={...j.menus[idx],body:j.menuBodies[idx].body,lifecycle:j.menuBodies[idx].lifecycle};
const own=j.contacts.filter(c=>c.actorId===actor),session=own[0].completion.token.session,make=(peerEnabled=true)=>createLifetimeLearner(actor,session,0,{peerEnabled});
const A=make(),W=make(false),empty=make();
for(const L of [A,W]){
 const frames=j.frames.filter(f=>f.actor===actor&&f.t<T),ds=j.decisions.filter(d=>d.actor===actor&&d.t<T),rows=own.filter(c=>c.endTick<T).sort((a,b)=>a.endTick-b.endTick);let ri=0,di=0;
 for(const f of frames){while(ri<rows.length&&rows[ri].endTick<=f.t)L.receive(rows[ri++]);while(di<ds.length&&ds[di].t<=f.t)L.noteDecision({...ds[di++],epoch:0});L.step(f,own.filter(c=>c.t<=f.t&&c.endTick>f.t));}
 while(ri<rows.length)L.receive(rows[ri++]);while(di<ds.length)L.noteDecision({...ds[di++],epoch:0});
}
let n=0;const check=f=>{f();n++};const z=A.propose(entry);
check(()=>a.equal(z.mechanism,'peer-attention'));check(()=>a.equal(z.index,2));check(()=>a.equal(z.proposal.hypothesis.motor,null));check(()=>a.notEqual(W.propose(entry).reason,'eligible'));check(()=>a.notEqual(empty.propose(entry).reason,'eligible'));
check(()=>a.deepEqual(A.inspect(),W.inspect()));check(()=>a.equal(A.inspect().some(x=>x.effect==='custody-observed'),false));check(()=>a.deepEqual(A.propose(entry),z));
for(const [k,v] of [['actor','mira'],['epoch',1]])check(()=>a.notEqual(A.propose({...entry,view:{...entry.view,[k]:v}}).reason,'eligible'));
check(()=>a.notEqual(A.propose({...entry,body:{...entry.body,thirst:'parched'}}).reason,'eligible'));check(()=>a.notEqual(A.propose({...entry,lifecycle:'ASLEEP'}).reason,'eligible'));
for(const k of ['sequence','freeHand']){check(()=>a.notEqual(A.propose({...entry,trace:{...entry.trace,[k]:0}}).reason,'eligible'));check(()=>a.notEqual(A.propose({...entry,trace:{...entry.trace,[k]:z.index}}).reason,'eligible'));}
const c=own.find(c=>attest(actor,c));
check(()=>a.equal(A.receive(c),null));check(()=>a.equal(A.receive({...c,actorId:'mira'}),null));check(()=>a.equal(A.receive({...c,completion:{...c.completion,token:{...c.completion.token,epoch:99}}}),null));
check(()=>a.equal(A.noteDecision({actor:'mira',epoch:0,t:T,action:{type:'grasp'}}),false));
check(()=>a.equal(A.noteDecision({actor,epoch:1,t:T,action:{type:'grasp'}}),false));
check(()=>a.equal(A.step({...j.frames.find(f=>f.actor===actor),epoch:2}),null));
for(let t=T;t<T+600;t++)A.noteDecision({actor,epoch:0,t,action:{type:'wait',seconds:1}});
check(()=>a.equal(A.stats().peaks.attempts,LIFETIME_RULES.attemptLimit));check(()=>a.equal(A.stats().attempts,LIFETIME_RULES.attemptLimit));
check(()=>a(A.stats().peaks.own<=64&&A.stats().peaks.contacts<=64&&A.stats().peaks.peer<=16&&A.stats().peaks.motion<=64));
check(()=>{A.close();a.equal(A.propose(entry).reason,'priority-or-scope');a.equal(A.inspect().length,0);a.equal(A.stats().peer,0);a.equal(A.stats().motion,0);});
console.log(n+' integrated lifetime safeguards passed');
