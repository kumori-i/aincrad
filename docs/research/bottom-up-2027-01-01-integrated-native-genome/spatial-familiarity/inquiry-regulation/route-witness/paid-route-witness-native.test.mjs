import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createNpc } from '../src/npc-state.js';
import { createEnvironment } from '../src/environment.js';
import { OZARK_WORLD_PROFILE } from '../src/ozark-world-geometry.js';
import { bindOzarkWorldAgent } from '../src/ozark-agent-world.js';
import { observeNpc, requestNpcAction, tickNpc } from '../src/npc.js';
import { enableResearchPaidMovement, drainResearchPaidMovement } from '../src/research-paid-movement.js';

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

function observeRun(opts,request,dt){
 const a=fixture(opts),b=fixture(opts);
 enableResearchPaidMovement(a.actor);
 const x=runAction(a,request,dt),y=runAction(b,request,dt);
 assert.deepEqual(a.actor,b.actor);
 assert.deepEqual(a.calls,b.calls);
 assert.deepEqual(x,y);
 const {rows,stats}=drainResearchPaidMovement(a.actor);
 assert.equal(stats.started,1);assert.equal(stats.finished,1);assert.deepEqual(stats.invalid,{});
 assert.equal(stats.dropped,0);assert.equal(stats.pending,false);assert.equal(rows.length,1);
 const row=rows[0],calls=a.calls.filter(x=>Math.hypot(x.dx,x.dy)>0);
 const paid=calls.reduce((sum,x)=>sum+x.paidSeconds,0),propelled=calls.reduce((sum,x)=>sum+Math.hypot(x.inputDx,x.inputDy),0),net=calls.reduce((sum,x)=>sum+x.distance,0);
 assert.ok(paid>0);assert.equal(row.paidSeconds,paid);assert.equal(row.fundedCalls,calls.length);assert.equal(row.propelledDistance,propelled);assert.equal(row.netDuringFundedDistance,net);
 assert.equal(row.code,x.code);assert.equal(row.eventId,x.eventId);assert.equal(row.endedAt,a.actor.elapsed);
 assert.deepEqual(row.start,{x:0,y:0});assert.deepEqual(row.end,a.actor.position);assert.deepEqual(row.action,request);
 assert.ok(row.paidSeconds<=row.endedAt-row.startedAt+1e-6);
 assert.deepEqual(drainResearchPaidMovement(a.actor).rows,[]);
 assert.equal(drainResearchPaidMovement(b.actor),null);
 return row;
}
test('funded blocked movement matches physically paid calls, disabled observer parity',()=>{
 const row=observeRun({wall:30},{type:'move',target:{x:80,y:0}},1/60);
 assert.equal(row.routeWitness.status,'stable-admitted-plan');assert.ok(row.routeWitness.waypoints.length);assert.deepEqual(row.routeWitness.blockedSegment.to,row.routeWitness.waypoints[row.routeWitness.index]);
 assert.equal(row.code,'ROUTE_BLOCKED');assert.ok(row.propelledDistance<80);assert.equal(row.ok,false);
});
test('funded arrival matches physically paid calls, disabled observer parity',()=>{
 const row=observeRun({wall:200},{type:'move',target:{x:80,y:0}},1/60);
 assert.equal(row.code,'ARRIVED');assert.equal(row.ok,true);assert.equal(row.routeWitness.status,'stable-admitted-plan');assert.equal(row.routeWitness.index,row.routeWitness.waypoints.length);assert.equal(row.routeWitness.blockedSegment,null);
 assert.ok(Math.hypot(row.end.x-80,row.end.y)<3);
});
test('unfunded immediate refusal does not create a paid receipt',()=>{
 const f=fixture();enableResearchPaidMovement(f.actor);
 assert.equal(requestNpcAction(f.actor,{type:'move',target:{x:9999,y:9999}},f.environment).code,'UNOBSERVED_TARGET');
 assert.deepEqual(drainResearchPaidMovement(f.actor).rows,[]);
});
