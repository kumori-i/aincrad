import {createHash} from 'node:crypto';
const clone=x=>structuredClone(x),hash=x=>createHash('sha256').update(x).digest().readUInt32LE()/2**32;
export function newChainWorld(seed,law){
 if(!['turn','press'].includes(law))throw Error('invalid law');
 let elapsed=0,effort=0,serial=0,id=0;
 const actor='visitor',session='chain-'+seed,epoch=0,scene='room',objects=[],groups=[];
 const make=(position,radius,shape,color,texture)=>({id:'body:'+ ++id,position,radius,appearance:{shape,color,texture},count:1,motion:'still'});
 for(let i=0;i<12;i++){
  const center={x:12*(i%4)+2*hash(seed+'|x|'+i),y:12*Math.floor(i/4)+2*hash(seed+'|y|'+i)};
  const theta=2*Math.PI*hash(seed+'|angle|'+i),dir={x:Math.cos(theta),y:Math.sin(theta)},r=.6,ar=.5,d=r+ar+1.2;
  const anchor=make(center,ar,'cube','grey','matte'),a=make({x:center.x+dir.x*d,y:center.y+dir.y*d},r,'round','amber','ribbed'),c=make({x:center.x-dir.x*d,y:center.y-dir.y*d},r,'round','blue','smooth');
  objects.push(anchor,a,c);groups.push({anchor,a,c,dir,ac:false,cc:false});
 }
 const observe=()=>({actor,session,epoch,scene,elapsed,effort,objects:clone(objects)}),controls=Object.freeze(['look','turn','press']),cost=Object.freeze({look:1,turn:2,press:2});
 function act(request){
  if(!controls.includes(request.type)||!objects.some(o=>o.id===request.targetId))throw Error('unsupported');
  const token={actor,session,epoch,sequence:++serial},start=observe(),begin={kind:'request',token:clone(token),sequence:3*serial,at:elapsed};
  const dispatch={kind:'dispatch-return',token:clone(token),sequence:3*serial+1,request:clone(request),admitted:true,threw:false};
  const dt=cost[request.type];elapsed+=dt;effort+=dt;
  const g=groups.find(g=>g.a.id===request.targetId||g.c.id===request.targetId);
  if(g){const first=g.a.id===request.targetId,allowed=first?!g.ac&&request.type===law:g.ac&&!g.cc&&request.type===(law==='turn'?'press':'turn');if(allowed){const o=first?g.a:g.c,d=g.anchor.radius+o.radius,sign=first?1:-1;o.position={x:g.anchor.position.x+sign*g.dir.x*d,y:g.anchor.position.y+sign*g.dir.y*d};if(first)g.ac=true;else g.cc=true;}}
  const result={ok:true,code:'completed',durationSeconds:dt},end=observe();
  const completion={kind:'completion',token:clone(token),sequence:3*serial+2,request:clone(request),eventId:serial,at:elapsed,result:clone(result)};
  const event={id:serial,token:clone(token),request:clone(request),at:elapsed,result:clone(result),handling:{source:'experienced',activeActionSeconds:dt}};
  elapsed+=1;const settled=observe();return {begin,dispatch,completion,event,request:clone(request),start,end,settled};
 }
 return Object.freeze({observe,act,controls,cost,actor});
}
