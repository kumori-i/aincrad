import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createNpc } from '../src/npc-state.js';
import { createEnvironment, tickEnvironment } from '../src/environment.js';
import { OZARK_WORLD_PROFILE, createOzarkWorldGeometry } from '../src/ozark-world-geometry.js';
import { bindOzarkWorldAgent } from '../src/ozark-agent-world.js';
import { observeNpc, requestNpcAction, tickNpc } from '../src/npc.js';
import { discoveryDecision } from '../src/discovery.js';
import { NpcController } from '../src/controller.js';
import { motorStalled, resetMotorWindow, recoveryChoice, isRecovery, hasPendingRecoveryRoute } from '../src/movement-recovery.js';
import { tickOzarkEcology } from '../src/ozark-ecology.js';
import { recordEvent } from '../src/npc-memory.js';
import { createOzarkState, writeOzarkSave, loadOzarkSave, OZARK_SAVE_KEY } from '../src/ozark-save.js';

function fixture({speed=1,drift=0,wall=30,jitter=false}={}){
  const actor=createNpc({id:'aster',mode:'discovery',seed:1});actor.position={x:0,y:0};
  const environment=createEnvironment(1,{mode:'discovery',populate:false});
  environment.ecology={plants:[],animals:[],materials:[]};
  const calls=[],control={wall,occluded:false,ground:'dry-ground',freeze:false};let count=0;
  const geometry={fundedAdvance:true,profile:OZARK_WORLD_PROFILE,bounds:{minX:-19000,maxX:19000,minY:-14200,maxY:14200},
    canOccupy:()=>true,classify:()=>({walkable:true,reason:'dry-ground'}),
    sample:()=>({paint:'oak-pine-woodland',canopy:0,light:1,elevation:200,habitat:'meadow'}),
    observe:()=>({ground:control.ground,nearby:[]}),groundAt:()=>control.ground,
    lineOfSight:()=>!control.occluded,
    advance(position,dx,dy,dt,sprint=false,mode='walk',funding){
      const before={...position},length=Math.hypot(dx,dy);const paid=length?(funding?funding(dt,1):dt):0;if(length)count++;
      if(length&&paid>0&&!control.freeze){
        const travel=jitter?(count%2?1:-1):CONFIG.walkSpeed*paid*speed;
        const x=position.x+dx/length*travel,y=position.y+dy/length*travel;
        if(x<=control.wall){position.x=x;position.y=y;}
      }
      const inputDx=position.x-before.x,inputDy=position.y-before.y;
      position.x+=drift*dt;
      const motion={paidSeconds:paid,inputDx,inputDy,distance:Math.hypot(position.x-before.x,position.y-before.y),driftDistance:Math.abs(drift*dt),waterSeconds:drift?dt:0,swimSeconds:0,climbSeconds:0,fallRiskSeconds:0,effortSeconds:paid};
      calls.push({dx,dy,before,after:{...position},dt,mode,...motion});return motion;
    }};
  bindOzarkWorldAgent(actor,geometry,{geometryIdentity:OZARK_WORLD_PROFILE.identity,agents:[actor]});
  observeNpc(actor,environment);return{actor,environment,geometry,calls,control};
}
function runAction(f,request={type:'move',target:{x:80,y:0}},dt=1/60){
  assert.equal(requestNpcAction(f.actor,request,f.environment).code,'STARTED');
  for(let count=0;f.actor.active&&count<30000;count++)tickNpc(f.actor,dt,f.environment);
  assert.equal(f.actor.active,null);return f.actor.lastResult;
}
function blocked(){const f=fixture();assert.equal(runAction(f).code,'ROUTE_BLOCKED');observeNpc(f.actor,f.environment);return f;}
const ordinary={type:'move',target:{x:0,y:80}};


test('observer-only pending recovery query preserves a valid paid retreat',()=>{
 const f=blocked(),n=f.actor,position={...n.position},before=structuredClone(n.memory);
 assert.equal(hasPendingRecoveryRoute(n),true);
 assert.equal(hasPendingRecoveryRoute(n),true);
 assert.deepEqual(n.memory,before);
 assert.deepEqual(n.position,position);
 const action=recoveryChoice(n,ordinary,'understanding');assert.ok(action);assert.equal(action.duration,.75);
 assert.equal(requestNpcAction(n,action,f.environment).code,'STARTED');
 assert.equal(isRecovery(n.active),true);assert.equal(hasPendingRecoveryRoute(n),false);
});
test('observer-only invalid sight does not prune pending recovery',()=>{
 const f=blocked(),n=f.actor;
 assert.equal(hasPendingRecoveryRoute(n),true);
 f.control.occluded=true;assert.equal(hasPendingRecoveryRoute(n),false);
 f.control.occluded=false;assert.equal(hasPendingRecoveryRoute(n),true);
 const action=recoveryChoice(n,ordinary,'understanding');assert.ok(action);assert.equal(action.duration,.75);
});
