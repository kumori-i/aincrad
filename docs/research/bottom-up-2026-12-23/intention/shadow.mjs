import assert from 'node:assert/strict';
import {carryExperiment} from './carry.mjs';
import {optionalChoiceOrigin,lastNativeChoiceOrigin,optionalRank} from './source/src/discovery.js';
import {readFileSync as r,writeFileSync as w} from 'node:fs';
import {perceive} from './source/src/perception.js';
import {createNpc} from './source/src/npc-state.js';
import {CONFIG} from './source/src/config.js';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState} from './source/src/ozark-save.js';
import {bindOzarkWorldAgent} from './source/src/ozark-agent-world.js';
import {PopulationRuntime} from './source/src/population.js';
const i=Number(process.argv[2]),site=JSON.parse(r('panel.json'))[i];
const g=createOzarkWorldGeometry(),s=createOzarkState(g,{communicationSeed:site.communication});
s.agents=s.agents.map(({id})=>Object.assign(createNpc({id,mode:'discovery',seed:site.seed}),{position:{...site[id]}}));
s.npc=s.agents[0];s.agents.forEach(n=>bindOzarkWorldAgent(n,g,s));
const receipts=[],choices=[],menus=[],samples=[],effects=[],emissions=[],attempts=[],seen=new Set();
const note=(out,mapKey,n,row)=>{const k=n.id+'|'+mapKey;if(!seen.has(k)){seen.add(k);out.push({t,actorId:n.id,...structuredClone(row)});}};
let t=0;
const contact=[],active=new Map(),menuViews=[],approach=[],origins=[],selected=[];
const verbs=['strike','grasp','pull'];
function view(n){
 const p=perceive(n,s.environment);
 return {inventory:[...p.inventory.items],objects:structuredClone(p.objects)};
}
const mode=process.argv[3], carry=carryExperiment(mode,view);
const rt=new PopulationRuntime(s,{cardinal:false,experimentalDiscovery:{
 choose(n,cs){menus.push({t,actorId:n.id,options:structuredClone(cs)});
   origins.push({t,actorId:n.id,ranks:structuredClone(optionalRank(n)),moves:cs.filter(c=>c.action.type==='move').map(c=>({origin:optionalChoiceOrigin(c.action),target:c.action.target,score:c.score}))});
   if(n.id==='mira'){
    const current=view(n), target=current.objects.find(v=>v.id===site.pair[1]);
    const pose={...n.position}, moves=cs.filter(c=>c.action.type==='move'&&c.action.target);
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    const ray=(p,q)=>{
     const total=dist(p,q),steps=Math.max(1,Math.ceil(total/4));
     return Array.from({length:steps+1},(_,i)=>g.classify(p.x+(q.x-p.x)*i/steps,p.y+(q.y-p.y)*i/steps).reason).find(k=>k!=='dry-ground')??'dry-ground';
    };
    approach.push({t,pose,target,body:structuredClone(n.feelings),best:cs.slice().sort((a,b)=>b.score-a.score)[0],moves:moves.map(c=>{
     const end=c.action.target;
     return {...c,closer:target?dist(pose,target.position)-dist(end,target.position):null,
      remaining:target?dist(end,target.position):null,
      dry:ray(pose,end),los:target?g.lineOfSight(end,target.position):false};
    })});
   }
   const ids=new Set(cs.filter(x=>verbs.includes(x.action.type)).map(x=>x.action.targetId));
   if(ids.size)menuViews.push({t,actorId:n.id,objects:view(n).objects.filter(v=>ids.has(v.id)),
    trials:n.discovery.experiments.filter(e=>verbs.includes(e.primitive)&&ids.has(e.targetId)).map(e=>({id:e.targetId,verb:e.primitive}))});
   return carry.optional(n,cs,t);
  },
 decision(n,x){carry.chosen(n,x,lastNativeChoiceOrigin(n),t);selected.push({t,actorId:n.id,origin:lastNativeChoiceOrigin(n),action:x.action,reason:x.reason});choices.push({t,actorId:n.id,body:{...n.feelings},inventory:[...n.inventory.items],effects:n.discovery.effects.map(e=>e.id),result:structuredClone(x)});},
 performed(n,action,result){attempts.push({t,actorId:n.id,action:structuredClone(action),result:structuredClone(result)});}
}});
rt.startActionCapture({capacity:256});
try{
 for(t=1;t<=3600;t++){
  s.elapsed+=CONFIG.fixedStep;rt.tick(CONFIG.fixedStep);
  for(const {actorId,capture:c} of rt.drainActionCapture()){
   assert.equal(c.counters.errors,0);assert.equal(c.counters.dropped,0);
   for(const row of c.rows)if(row.kind==='completion'||row.kind==='dispatch-return'){
    receipts.push({t,actorId,row});
    carry.receipt(s.agents.find(n=>n.id===actorId),row,t);
    const request=row.normalizedRequest??row.request,key=actorId+'|'+row.token?.sequence;
    if(!verbs.includes(request?.type))continue;
    const n=s.agents.find(a=>a.id===actorId);
    if(row.kind==='dispatch-return'&&row.admitted)active.set(key,{t,actorId,request,start:view(n),dispatch:row});
    if(row.kind==='completion'&&active.has(key)){
     const at=active.get(key);active.delete(key);
     contact.push({...at,endTick:t,end:view(n),completion:row});
    }
   }
  }
  for(const n of s.agents){
   for(const e of n.discovery.experiments)if(e.primitive==='sample')note(samples,'sample|'+e.id,n,{e});
   for(const e of n.physiology.feedback)note(emissions,'emission|'+e.id,n,{e});
   for(const e of n.discovery.effects){
    const proof=n.memory.experience.find(x=>x.id===e.proofEventId);
    note(effects,'effect|'+e.id,n,{e,proof,techniques:n.discovery.techniques});
   }
  }
 }
 w(mode+'.json',JSON.stringify({carry:carry.events,site,origins,selected,approach,contact,menuViews,samples,receipts,choices,menus,attempts,effects,emissions},null,2)+'\n');
}finally{rt.dispose();}
