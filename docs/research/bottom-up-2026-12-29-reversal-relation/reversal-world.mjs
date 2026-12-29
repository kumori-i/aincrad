import {createHash} from 'node:crypto';
const clone=x=>structuredClone(x),hash=x=>createHash('sha256').update(x).digest().readUInt32LE()/2**32;
export function newReversalWorld(seed,law,{reverse=true}={}){
 if(!['turn','press'].includes(law))throw Error('invalid fixture');
 let elapsed=0,effort=0,serial=0,id=0;
 const actor='visitor',session='reverse-'+seed,epoch=0,scene='room',objects=[],pairs=[];
 const make=(position,radius,shape,color,texture)=>({id:'body:'+ ++id,position,radius,appearance:{shape,color,texture},count:1,motion:'still'});
 const order=Array.from({length:16},(_,i)=>i).sort((a,b)=>hash(seed+'|initial|'+a)-hash(seed+'|initial|'+b)||a-b),closed=new Set(order.slice(0,8));
 for(let i=0;i<16;i++){
  const touching=closed.has(i);
  // Each pair has a separate physical actuator mechanism. These fixture
  // variables never appear in observations or menu scores.
  const center={x:12*(i%4)+2*hash(seed+'|x|'+i),y:12*Math.floor(i/4)+2*hash(seed+'|y|'+i)};
  const angle=2*Math.PI*hash(seed+'|angle|'+i),dir={x:Math.cos(angle),y:Math.sin(angle)},r=.6,ar=.5,d=touching?r+ar:r+ar+1.2;
  const anchor=make(center,ar,'cube','grey','matte'),subject=make({x:center.x+dir.x*d,y:center.y+dir.y*d},r,'round','amber','ribbed');
  objects.push(anchor,subject);pairs.push({anchor,subject,dir,touching});
 }
 // Same visibility with no relation label or effective action label exposed.
 const observe=()=>({actor,session,epoch,scene,elapsed,effort,objects:clone(objects)});
 const controls=Object.freeze(['look','turn','press']),cost=Object.freeze({look:1,turn:2,press:2});
 function act(request){
  if(!controls.includes(request.type)||!objects.some(o=>o.id===request.targetId))throw Error('unsupported');
  const token={actor,session,epoch,sequence:++serial},start=observe(),begin={kind:'request',token:clone(token),sequence:3*serial,at:elapsed};
  const dispatch={kind:'dispatch-return',token:clone(token),sequence:3*serial+1,request:clone(request),admitted:true,threw:false};
  const dt=cost[request.type];elapsed+=dt;effort+=dt;
  const pair=pairs.find(p=>p.subject.id===request.targetId);
  const closing=reverse&&serial>16?(law==='turn'?'press':'turn'):law,opening=closing==='turn'?'press':'turn';
  if(pair&&request.type===(pair.touching?opening:closing)){
   const {anchor,subject,dir}=pair,d=anchor.radius+subject.radius+(pair.touching?1.2:0);
   subject.position={x:anchor.position.x+dir.x*d,y:anchor.position.y+dir.y*d};pair.touching=!pair.touching;
  }
  // Result intentionally does not say whether or what physical change occurred.
  const result={ok:true,code:'completed',durationSeconds:dt},end=observe();
  const completion={kind:'completion',token:clone(token),sequence:3*serial+2,request:clone(request),eventId:serial,at:elapsed,result:clone(result)};
  const event={id:serial,token:clone(token),request:clone(request),at:elapsed,result:clone(result),handling:{source:'experienced',activeActionSeconds:dt}};
  elapsed+=1;const settled=observe();
  return {begin,dispatch,completion,event,request:clone(request),start,end,settled};
 }
 return Object.freeze({observe,act,controls,cost,actor});
}
