import a from 'node:assert/strict';import {createInterruptedLineageMemory,INTERRUPTED_LINEAGE_RULES} from '../experimental.mjs';
const s={actor:'a',session:'s',epoch:0,scene:'v'};
const make=(i=1)=>({origin:{...s,source:'root'+i,sourceCue:'cue',motor:'move',event:1+i*10,at:1+i*10,output:'piece'+i,outputCue:'new'},release:{event:2+i*10,t:20,end:21,paid:1},regrasp:{event:3+i*10,t:22,end:23,paid:1},sample:{event:4+i*10,t:24,end:25,ingestion:'i'+i,paid:1},samples:2,feedback:{...s,sourceTarget:'piece'+i,outputTarget:'piece'+i,sourceCue:'new',outputCue:'new',firstEvent:3+i*10,secondEvent:4+i*10,ingestionId:'i'+i,recognitionEvent:5+i*10,sampledAt:2+i*10,recognizedAt:3+i*10,effect:'effect'},provenance:'own-origin-with-sampled-visible-interruption',uninterrupted:false});
const m=createInterruptedLineageMemory(s,(_,e)=>e,{limit:1});
const x=make();a(m.receive(x));a.equal(m.receive(x),null);a.equal(m.available({...s,at:13,sourceCue:'cue',motor:'move'}).length,0);a.equal(m.available({...s,at:14,sourceCue:'cue',motor:'move'}).length,1);
a.equal(m.receive({...make(2),samples:0}),null);a.equal(m.receive({...make(2),uninterrupted:true}),null);a.equal(m.receive({...make(2),feedback:{...make(2).feedback,actor:'b'}}),null);a.equal(m.receive({...make(2),feedback:{...make(2).feedback,ingestionId:'wrong'}}),null);
a(m.receive(make(2)));a.equal(m.inspect().length,1);a.equal(m.inspect()[0].origin.source,'root2');a.deepEqual(m.available({...s,epoch:1,at:30,sourceCue:'cue',motor:'move'}),[]);
m.close();a.deepEqual(m.inspect(),[]);a.equal(m.receive(make(3)),null);a.equal(INTERRUPTED_LINEAGE_RULES.limit,64);
console.log('Interrupted lineage: private scope, explicit continuity witness, event order, ingestion linkage, bounded storage, query timing and closure verified');
