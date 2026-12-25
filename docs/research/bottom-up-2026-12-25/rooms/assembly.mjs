import {createHash} from 'node:crypto';
export function createAssembly(seed,firstControl){
 if(!['slide','twist'].includes(firstControl))throw Error('invalid physical variant');
 const secondControl=firstControl==='slide'?'twist':'slide';
 let elapsed=0,serial=0,nextId=1,effort=0,room=0;
 const actor='visitor',bodies=[],events=[];
 function add(kind,count,shape,color,texture,area){
  const item={hidden:kind,area,public:{id:'object:'+nextId++,count,appearance:{shape,color,texture}}};bodies.push(item);return item;
 }
 // Each physical source is allocated before the agent takes its first action.
 for(const area of [0,1]){
  for(let i=0;i<4;i++)add('container',2,'hexagonal','ochre','grooved',area);
  for(let i=0;i<3;i++)add('inert-capsule',1,'oval','silver','matte',area);
  for(let i=0;i<2;i++)add('block',1,'square','blue','rough',area);
  add('exit',0,'arch','gray','smooth',area);
 }
 const controls=Object.freeze(['look','slide','twist']),cost=Object.freeze({look:1,slide:2,twist:2,move:2});
 const visible=()=>bodies.filter(x=>x.area===room);
 const observe=()=>({objects:structuredClone(visible().map(x=>x.public)),room,elapsed,effort});
 const actionsFor=id=>{const b=visible().find(x=>x.public.id===id);return !b?[]:b.hidden==='exit'?[...controls,'move']:[...controls];};
 function act(request){
  const b=visible().find(x=>x.public.id===request.targetId);
  if(!b||!actionsFor(request.targetId).includes(request.type))throw Error('not an available local control');
  const token={actor,session:'assembly-'+seed,epoch:0,sequence:++serial},start=observe();
  elapsed+=cost[request.type];effort+=cost[request.type];
  let result={ok:true,code:request.type==='look'?'observed':'contact_unchanged',durationSeconds:cost[request.type]};
  if(request.type==='move'){room=1-room;result={ok:true,code:'moved',durationSeconds:cost.move};}
  else{
   const first=b.hidden==='container'&&request.type===firstControl;
   const second=b.hidden==='active-capsule'&&request.type===secondControl;
   if(b.public.count>0&&(first||second)){
    b.public.count--;
    const part=first?add('active-capsule',1,'oval','silver','matte',room):add('bead',1,'round','violet','smooth',room);
    result={ok:true,code:'piece_separated',durationSeconds:cost[request.type],resultObjectId:part.public.id};
   }
  }
  const event={id:serial,request:structuredClone(request),result:structuredClone(result),token:structuredClone(token)};events.push(event);
  return {request:structuredClone(request),dispatch:{admitted:true,token:structuredClone(token)},completion:{token:structuredClone(token),eventId:event.id,result:structuredClone(result)},start,end:observe()};
 }
 return Object.freeze({observe,act,actor,controls,cost,actionsFor});
}
export function optionalMenu(world,attempts,step,seed){
 const cs=[];
 for(const o of world.observe().objects)for(const type of world.actionsFor(o.id)){
  const repeated=attempts.some(a=>a.targetId===o.id&&a.type===type);
  const q=createHash('sha256').update([seed,step,o.id,type].join('|')).digest().readUInt32LE()/2**32;
  cs.push({action:{type,targetId:o.id},score:5+q*2+(repeated?0:1)-.15*world.cost[type]});
 }
 return cs;
}
