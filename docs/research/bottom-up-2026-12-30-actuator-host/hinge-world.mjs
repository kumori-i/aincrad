// Independent abstract joint environment. A selected motor pulse is integrated
// over time; no command sets the angle, target result, or learned state.
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest().readUInt32LE()/2**32;
const clone=structuredClone, round=x=>Math.round(x*1e6)/1e6;
export const STEP=.025,ACTIVE=40,SETTLE=80,MOTORS=Object.freeze(['pulse-a','pulse-b']);
export function newHingeWorld(seed,orientation){
 if(!Number.isSafeInteger(seed)||![-1,1].includes(orientation))throw Error('invalid world');
 const actor='joint-visitor',session='hinges-'+seed,epoch=0,scene='actuator-bench';
 const joints=Array.from({length:12},(_,i)=>({id:'joint:'+i,appearance:{shell:'neutral',finish:'brushed'},q:0,v:0,inertia:.8+.4*hash(seed+'i'+i),drag:1+.4*hash(seed+'d'+i),friction:.16+.12*hash(seed+'f'+i),limit:.58+.15*hash(seed+'l'+i),orientation}));
 let ticks=0,effort=0,energy=0,serial=0;
 const bounds=j=>j.orientation===1?[0,j.limit]:[-j.limit,0];
 const sensed=j=>({id:j.id,appearance:clone(j.appearance),angle:round(j.q),velocity:round(j.v),contact:Math.abs(j.q)<1e-8||Math.abs(Math.abs(j.q)-j.limit)<1e-8});
 const observe=()=>({actor,session,epoch,scene,ticks,elapsed:ticks*STEP,effort,energy:round(energy),joints:joints.map(sensed)});
 const controls=()=>joints.flatMap(j=>MOTORS.map(type=>({targetId:j.id,type})));
 function act(q){
  const j=joints.find(j=>j.id===q.targetId);
  if(!j||!MOTORS.includes(q.type))throw Error('not feasible');
  const token={actor,session,epoch,sequence:++serial},start=observe(),begin={kind:'request',token:clone(token),sequence:3*serial,at:start.ticks};
  const dispatch={kind:'dispatch-return',token:clone(token),sequence:3*serial+1,request:clone(q),admitted:true,threw:false},trace=[];
  const [lo,hi]=bounds(j),direction=q.type===MOTORS[0]?1:-1;
  const sample=(i,input)=>({tick:ticks,angle:round(j.q),velocity:round(j.v),contact:sensed(j).contact,activation:input,energy:round(energy),step:i});
  trace.push(sample(0,0));
  let end=null;
  for(let i=1;i<=ACTIVE+SETTLE;i++){
   const input=i<=ACTIVE?direction:0;
   const torque=2.6*input, drag=j.drag*j.v,friction=Math.abs(j.v)>1e-10?Math.sign(j.v)*j.friction:Math.sign(torque)*Math.min(Math.abs(torque),j.friction);
   let v=j.v+STEP*(torque-drag-friction)/j.inertia;
   if(!input&&v*j.v<=0)v=0;
   j.q+=STEP*v;j.v=v;
   if(j.q<lo){j.q=lo;j.v=0;}if(j.q>hi){j.q=hi;j.v=0;}
   if(input){effort+=1/ACTIVE;energy+=STEP*(.35+Math.abs(torque*j.v));}
   ticks++;
   trace.push(sample(i,input));
   if(i===ACTIVE){effort=start.effort+1;end=observe();}
  }
  const settled=observe(),result={ok:true,code:'completed',durationSeconds:1};
  const completion={kind:'completion',token:clone(token),sequence:3*serial+2,request:clone(q),eventId:serial,at:end.ticks,result:clone(result)};
  const event={id:serial,token:clone(token),request:clone(q),at:end.ticks,result:clone(result),handling:{source:'experienced',activeActionSeconds:1}};
  return {begin,dispatch,completion,event,request:clone(q),start,end,settled,trace};
 }
 return Object.freeze({actor,observe,controls,act});
}
export function optionalMenu(w,attempts,step,seed){
 return w.controls().map(action=>({action,score:5+2*hash([seed,step,action.targetId,action.type].join('|'))+(attempts.some(a=>a.targetId===action.targetId&&a.type===action.type)?0:1)}));
}
