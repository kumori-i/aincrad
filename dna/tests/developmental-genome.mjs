import a from 'node:assert/strict';import {createDevelopmentalGenome} from '../experimental.mjs';
import {readFileSync} from 'node:fs';
a.deepEqual(readFileSync(new URL('../experimental/developmental-genome.mjs',import.meta.url)),readFileSync(new URL('../../docs/research/bottom-up-2026-12-31-developmental-genome-runtime/developmental-genome.mjs',import.meta.url)));
const lifecycle={proof:0,lifetime:0,body:0,closed:0};
function config(){
 return {categories:['detached','blocked'],attestOutcome:(_,raw)=>raw.record,
 createProofPort:s=>{lifecycle.proof++;return {scope:s,close(){lifecycle.closed++}};},
 createLifetimePort:(s,model)=>{lifecycle.lifetime++;return {scope:s,model,close(){lifecycle.closed++}};},
 createBodyPort:(s,make)=>{lifecycle.body++;const memory=make((_,x)=>x);return {scope:s,memory,close(){memory.close();lifecycle.closed++}};}};
}
const g=createDevelopmentalGenome(config()),m={actor:'mira',session:'capture-1',epoch:0},as={actor:'aster',session:'capture-2',epoch:0};
const x=g.open(m),y=g.open(as);
a.equal(x.lifetime.model,x.outcome);a.equal(y.lifetime.model,y.outcome);a.notEqual(x.outcome,y.outcome);a.notEqual(x.body.memory,y.body.memory);
a.equal(g.open(m),x);a.equal(g.get('mira'),x);a.equal(lifecycle.proof,2);a.equal(lifecycle.lifetime,2);a.equal(lifecycle.body,2);
const rec={...m,scene:'world',target:'old',cue:'shape',motor:'pull',sequence:1,event:1,startedAt:1,at:2,paid:1,effect:'detached'};
const receipt={completion:{token:{...m,sequence:1},eventId:1},request:{type:'pull',targetId:'old'},record:rec};
a(x.outcome.receive(receipt));a.equal(y.outcome.receive(receipt),null);a.equal(y.outcome.inspect().length,0);a.equal(x.outcome.inspect().length,1);
const body={...m,scene:'world',sourceCue:'cue',sourceTarget:'old',outputCue:'out',outputTarget:'part',firstMotor:'pull',firstEvent:1,acquiredAt:2,secondMotor:'sample',secondEvent:2,sampledAt:3,ingestionId:'i',feedbackId:'f',recognitionEvent:3,recognizedAt:4,effect:'sustained',hunger:'easing',thirst:'unchanged',energy:'easing',pain:'none'};
a(x.body.memory.receive(body));a.equal(y.body.memory.receive(body),null);
const intent={...m,outputTarget:'part',paths:[{need:'energy'}]};
a(x.setIntention(intent));intent.paths[0].need='changed';a.equal(x.getIntention().paths[0].need,'energy');
const copy=x.getIntention();copy.paths[0].need='changed';a.equal(x.getIntention().paths[0].need,'energy');a.equal(y.getIntention(),null);a.equal(y.setIntention(intent),false);
const z=g.open({...m,epoch:1});a.notEqual(z,x);a.equal(z.outcome.inspect().length,0);a.equal(z.body.memory.inspect().length,0);a.equal(z.getIntention(),null);a.equal(x.getIntention(),null);a.equal(x.setIntention(intent),false);a.equal(x.outcome.receive(receipt),null);a.equal(x.body.memory.receive(body),null);a.throws(()=>g.open(m),/Retired/);
a.equal(g.get('aster'),y);a.equal(lifecycle.proof,3);a.equal(lifecycle.closed,3);
a.equal(g.retire('aster'),true);a.equal(g.get('aster'),null);a.equal(g.retire('aster'),false);a.throws(()=>g.open(as),/Retired/);
g.dispose();a.equal(g.get('mira'),null);a.equal(lifecycle.closed,9);a.throws(()=>g.open({...m,epoch:2}),/disposed/);
const bad=createDevelopmentalGenome({...config(),createBodyPort:(s,make)=>{make(()=>null);make(()=>null);}});a.throws(()=>bad.open(m),/already provisioned/);a.equal(bad.get('mira'),null);bad.dispose();
const noBody=createDevelopmentalGenome({...config(),createBodyPort:()=>({close(){}})});a.throws(()=>noBody.open(m),/one body memory/);
console.log('Genome lifecycle, one-model injection, scope isolation, intention privacy, retirement and cleanup guards passed');
