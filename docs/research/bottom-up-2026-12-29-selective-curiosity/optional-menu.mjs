import {createHash} from 'node:crypto';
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
