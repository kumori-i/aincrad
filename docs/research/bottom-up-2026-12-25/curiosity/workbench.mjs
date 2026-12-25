import {createHash} from 'node:crypto';
// Native workbench engine; no Aincrad imports. Rule is private to this closure.
export function newWorkbench(seed,releaseControl,{reverseAt=null}={}) {
 if(!['turn','press'].includes(releaseControl))throw Error('unknown rule');
 let elapsed=0,serial=0,nextId=1,effort=0;
 const objects=[], events=[],actor='visitor';
 const make=(count,shape,color,texture)=>({id:'object:'+nextId++,count,appearance:{shape,color,texture}});
 for(let i=0;i<4;i++)objects.push(make(3,'ring','amber','ribbed'));
 for(let i=0;i<3;i++)objects.push(make(1,'block','blue','smooth'));
 const controls=Object.freeze(['look','turn','press']);
 const cost=Object.freeze({look:1,turn:2,press:2});
 const clone=x=>structuredClone(x);
 const observe=()=>({objects:clone(objects),elapsed,effort});
 function act(request){
  if(!controls.includes(request.type)||!objects.some(o=>o.id===request.targetId))throw Error('unsupported request');
  const token={actor,session:'workbench-'+seed,epoch:0,sequence:++serial};
  const start=observe(),subject=objects.find(o=>o.id===request.targetId);
  // All three actions take time and effort even if physical state is unchanged.
  elapsed+=cost[request.type];effort+=cost[request.type];
  let result={ok:true,code:request.type==='look'?'observed':'contact_unchanged',durationSeconds:cost[request.type]};
  const activeControl=reverseAt!==null&&serial>reverseAt?(releaseControl==='turn'?'press':'turn'):releaseControl;
  if(subject.appearance.shape==='ring'&&subject.count>0&&request.type===activeControl){
    subject.count--;
    const loose=make(1,'disc','amber','smooth');objects.push(loose);
    result={ok:true,code:'loose_disc',durationSeconds:cost[request.type],resultObjectId:loose.id};
  }
  const event={id:serial,at:elapsed,request:clone(request),result:clone(result),token:clone(token)};
  events.push(event);
  return {request:clone(request),dispatch:{admitted:true,token:clone(token)},completion:{token:clone(token),eventId:event.id,result:clone(result)},start,end:observe()};
 }
 // No true rule is exported. Only public observations, innate actuator list,
 // generic costs and physically executed local action receipts.
 return Object.freeze({observe,act,controls,cost,actor});
}
// Base curiosity score from own attempt history and reproducible random draw.
// Neither object identity nor release law is a source of meaning.
export function optionalMenu(world,attempts,step,seed){
 const {objects}=world.observe(),cs=[];
 for(const o of objects){
  for(const type of world.controls){
    const repeats=attempts.filter(a=>a.action.targetId===o.id&&a.action.type===type).length;
    const q=createHash('sha256').update([seed,step,o.id,type].join('|')).digest().readUInt32LE()/2**32;
    const score=5+q*2+(repeats?0:1)-.15*world.cost[type];
    cs.push({action:{type,targetId:o.id},score});
  }
 }
 return cs;
}
