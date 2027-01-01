import a from 'node:assert/strict';import {createPendingBodyEpisodeMemory,PENDING_BODY_RULES} from '../experimental.mjs';
const s={actor:'a',session:'s',epoch:0,scene:'v'},r=(i)=>({...s,sourceTarget:'source'+i,sourceCue:'x',firstMotor:'make',firstEvent:i*10,acquiredAt:i*10,outputTarget:'piece'+i,outputCue:'y',secondMotor:'try',secondEvent:i*10+1,sampledAt:i*10+1,ingestionId:'i'+i});
const f=(i,j=2,effect='change')=>({...s,ingestionId:'i'+i,secondEvent:i*10+1,outputTarget:'piece'+i,feedbackId:'f'+i+j,recognitionEvent:i*10+j,recognizedAt:i*10+j,effect,hunger:'same',thirst:'same',energy:'easing',pain:'none'});
const m=createPendingBodyEpisodeMemory(s,(_,x)=>x,(_,x,record,proof)=>proof?.id===record.secondEvent?x:null,{limit:1});
a.equal(m.feedback(f(1)),null);a.deepEqual(m.register({record:r(1),proof:{id:11}}),r(1));a.equal(m.register({record:r(1),proof:{id:11}}),null);a.equal(m.feedback({...f(1),actor:'b'}),null);a.equal(m.feedback({...f(1),outputTarget:'faked'}),null);a.equal(m.feedback({...f(1),recognizedAt:10}),null);
a.equal(m.feedback(f(1)).sourceTarget,'source1');a.equal(m.feedback(f(1,3)),null);a.equal(m.feedback(f(1,3,'other')).effect,'other');
a(m.register({record:r(2),proof:{id:21}}));a.equal(m.feedback(f(1,4,'different')),null);a.equal(m.stats().evicted,1);a.equal(m.feedback(f(2)).outputTarget,'piece2');a.equal(m.stats().recognized,3);a.equal(m.stats().pending,1);a.equal(PENDING_BODY_RULES.limit,64);
m.close();a.equal(m.feedback(f(2,3,'other')),null);a.equal(m.register({record:r(3),proof:{id:31}}),null);a.equal(m.stats().pending,0);
console.log('Pending bodily episode: direct sample-time proof, identity, chronology, multi-effect, bounded eviction, opacity and closure guards passed');
