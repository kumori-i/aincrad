import {createHash} from 'node:crypto';
const clone=structuredClone,hash=x=>createHash('sha256').update(x).digest().readUInt32LE()/2**32,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function newTravelWorld(seed,law){
 if(!['turn','press'].includes(law))throw Error('law');
 let elapsed=0,effort=0,serial=0,id=0,area=0,position={x:0,y:0};
 const actor='visitor',session='travel-'+seed,epoch=0,scene='corridor',objects=[],groups=[],centers=[0,48,96];
 const make=(p,radius,shape,color,texture)=>({id:'body:'+ ++id,position:p,radius,appearance:{shape,color,texture},count:1,motion:'still'});
 for(let room=0;room<3;room++)for(let i=0;i<4;i++){
  const j=room*4+i,r=.6,ar=.5,d=r+ar+1.2,center={x:centers[room]+(i%2?6:-6)+hash(seed+'|x|'+j),y:(i<2?-6:6)+hash(seed+'|y|'+j)},theta=2*Math.PI*hash(seed+'|angle|'+j),dir={x:Math.cos(theta),y:Math.sin(theta)};
  const anchor=make(center,ar,'cube','grey','matte'),a=make({x:center.x+dir.x*d,y:center.y+dir.y*d},r,'round','amber','ribbed'),c=make({x:center.x-dir.x*d,y:center.y-dir.y*d},r,'round','blue','smooth');
  objects.push(anchor,a,c);groups.push({anchor,a,c,dir,ac:false,cc:false});
 }
 const exits=()=>[-1,1].filter(d=>area+d>=0&&area+d<centers.length).map(d=>({id:'opening:'+area+':'+d,position:{x:position.x+d*10,y:0},direction:{x:d,y:0}}));
 const observe=()=>({actor,session,epoch,scene,elapsed,effort,position:clone(position),exits:clone(exits()),objects:clone(objects.filter(o=>dist(o.position,position)<=18))});
 const controls=Object.freeze(['look','turn','press']),cost=Object.freeze({look:1,turn:2,press:2,move:4});
 function menuTargets(){const v=observe();return [...v.objects.map(o=>({id:o.id,types:controls})),...v.exits.map(o=>({id:o.id,types:['move']}))];}
 function act(request){
  const target=menuTargets().find(o=>o.id===request.targetId);if(!target||!target.types.includes(request.type))throw Error('not feasible');
  const token={actor,session,epoch,sequence:++serial},start=observe(),begin={kind:'request',token:clone(token),sequence:3*serial,at:elapsed};
  const dispatch={kind:'dispatch-return',token:clone(token),sequence:3*serial+1,request:clone(request),admitted:true,threw:false};
  const dt=cost[request.type];let path=null;
  if(request.type==='move'){
   const exit=start.exits.find(e=>e.id===request.targetId);
   path=[{at:elapsed,position:clone(position)}];
   for(let i=0;i<4;i++){position.x+=12*exit.direction.x;elapsed++;effort++;path.push({at:elapsed,position:clone(position)});}
   area+=exit.direction.x;
  }else{
   const g=groups.find(g=>g.a.id===request.targetId||g.c.id===request.targetId);
   if(g){const first=g.a.id===request.targetId,allowed=first?!g.ac&&request.type===law:g.ac&&!g.cc&&request.type===(law==='turn'?'press':'turn');if(allowed){const o=first?g.a:g.c,d=g.anchor.radius+o.radius,sign=first?1:-1;o.position={x:g.anchor.position.x+sign*g.dir.x*d,y:g.anchor.position.y+sign*g.dir.y*d};if(first)g.ac=true;else g.cc=true;}}
  }
  if(request.type!=='move'){elapsed+=dt;effort+=dt;}const result={ok:true,code:'completed',durationSeconds:dt},end=observe();
  const completion={kind:'completion',token:clone(token),sequence:3*serial+2,request:clone(request),eventId:serial,at:elapsed,result:clone(result)},event={id:serial,token:clone(token),request:clone(request),at:elapsed,result:clone(result),handling:{source:'experienced',activeActionSeconds:dt}};
  elapsed+=1;const settled=observe();return {begin,dispatch,completion,event,request:clone(request),start,end,settled,...(path?{path}: {})};
 }
 return Object.freeze({observe,act,controls,cost,actor,menuTargets});
}
export function optionalMenu(world,attempts,step,seed){
 const cs=[];for(const o of world.menuTargets())for(const type of o.types){
  const repeats=attempts.filter(a=>a.action.targetId===o.id&&a.action.type===type).length,q=hash([seed,step,o.id,type].join('|'));
  cs.push({action:{type,targetId:o.id},score:5+q*2+(repeats?0:1)-.15*world.cost[type]});
 }return cs;
}
