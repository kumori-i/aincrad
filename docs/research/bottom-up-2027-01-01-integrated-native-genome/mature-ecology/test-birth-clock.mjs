import a from 'node:assert/strict';import {createNpc} from './source/src/npc-state.js';import {freshActorAtWorldTime,normalizeBirthTimes,BIRTH_CLOCK_FIELDS} from './fresh-birth-clock.mjs';
for(const id of ['aster','mira']){
 const seed=76520,position={x:100,y:200},at=14400;
 const base=createNpc({id,mode:'discovery',seed});base.position={...position};const npc=freshActorAtWorldTime({id,seed,position,at});
 a.deepEqual(normalizeBirthTimes(npc,at),base);a.deepEqual(npc.physiology,base.physiology);a.deepEqual(npc.feelings,base.feelings);
 a.equal(npc.elapsed,at);a.equal(npc.lifecycleAt,at);a.equal(npc.cognition.bornAt,at);a.equal(npc.physiology.clockHours,0);
 a.deepEqual(npc.memory.experience,[]);a.deepEqual(npc.discovery.techniques,[]);a.deepEqual(npc.discovery.effects,[]);a.deepEqual(npc.inventory.items,[]);
 for(const path of BIRTH_CLOCK_FIELDS){const get=o=>path.reduce((x,k)=>x[k],o);a.equal(get(npc)-at,get(base));}
}
a.throws(()=>freshActorAtWorldTime({id:'aster',seed:1,position:{x:0,y:0},at:-1}));
console.log('Fresh-birth timestamp normalization: blank body, memory, relative timers and 17 clock fields exact for both agents');
