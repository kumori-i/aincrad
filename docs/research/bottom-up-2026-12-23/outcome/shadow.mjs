import assert from 'node:assert/strict';
import {readFileSync as r,writeFileSync as w} from 'node:fs';
import {interactEcologyObject} from './source/src/ecology.js';
import {attestedChange,chooseFromExperience} from './outcome-rule.mjs';
import {keepOptional} from './public-motion.mjs';
import {perceive} from './source/src/perception.js';
import {createNpc} from './source/src/npc-state.js';
import {CONFIG} from './source/src/config.js';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState} from './source/src/ozark-save.js';
import {bindOzarkWorldAgent} from './source/src/ozark-agent-world.js';
import {PopulationRuntime} from './source/src/population.js';
const i=Number(process.argv[2]),site=JSON.parse(r('panel.json'))[i];
const arm=process.argv[3];assert.ok(['full','mask','omit'].includes(arm));assert.equal(i,1);
const g=createOzarkWorldGeometry(),s=createOzarkState(g,{communicationSeed:site.communication});
s.agents=s.agents.map(({id})=>Object.assign(createNpc({id,mode:'discovery',seed:site.seed}),{position:{...site[id]}}));
s.npc=s.agents[0];s.agents.forEach(n=>bindOzarkWorldAgent(n,g,s));
const receipts=[],choices=[],menus=[],samples=[],effects=[],emissions=[],attempts=[],seen=new Set();
const note=(out,mapKey,n,row)=>{const k=n.id+'|'+mapKey;if(!seen.has(k)){seen.add(k);out.push({t,actorId:n.id,...structuredClone(row)});}};
let t=0;
const contact=[],active=new Map(),menuViews=[];
const verbs=['strike','grasp','pull'];
function view(n){
 const p=perceive(n,s.environment);
 return {inventory:[...p.inventory.items],objects:structuredClone(p.objects)};
}
let staged=null,fired=null;
const gates=[],demotions=[];
const mira=s.agents.find(n=>n.id==='mira');
const plants=s.environment.ecology.plants,anchor=plants.find(p=>p.id===site.anchor);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const stock=plants.filter(p=>p.kind===site.kind&&p.stage==='ripe'&&p.quantity>=4&&dist(p.position,site.mira)>3600)
 .sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}))[0];
assert.ok(stock);
let first=null;
function rank(n,cs){
 if(n!==mira||!staged||fired||effects.some(x=>x.actorId===n.id&&x.e.effect==='sustained'))return;
 const gate=chooseFromExperience(n,first,cs,view(n).objects,attempts,arm,t);
 if(!gate)return;
 gates.push(gate);
 if(gate.selected==null)return;
 fired=gate;return gate.selected;
}
const rt=new PopulationRuntime(s,{cardinal:false,experimentalDiscovery:{
 choose(n,cs){menus.push({t,actorId:n.id,options:structuredClone(cs)});
   const ids=new Set(cs.filter(x=>verbs.includes(x.action.type)).map(x=>x.action.targetId));
   if(ids.size)menuViews.push({t,actorId:n.id,objects:view(n).objects.filter(v=>ids.has(v.id)),
    trials:n.discovery.experiments.filter(e=>verbs.includes(e.primitive)&&ids.has(e.targetId)).map(e=>({id:e.targetId,verb:e.primitive}))});
   if(staged&&n===mira){
    const publicObjects=new Map(view(n).objects.map(o=>[o.id,o]));
    for(const c of cs){
     const obj=publicObjects.get(c.action.targetId);
     if(!keepOptional(c,obj)){demotions.push({t,target:c.action.targetId,motion:obj.motion,score:c.score});c.score-=100;}
    }
   }
   return rank(n,cs);
  },
 decision(n,x){choices.push({t,actorId:n.id,body:{...n.feelings},inventory:[...n.inventory.items],effects:n.discovery.effects.map(e=>e.id),result:structuredClone(x)});},
 performed(n,action,result){attempts.push({t,actorId:n.id,action:structuredClone(action),result:structuredClone(result)});}
}});
rt.startActionCapture({capacity:256});
try{
 for(t=1;t<=7200;t++){
  if(!staged&&!first){
   first=contact.find(x=>x.actorId==='mira'&&x.request.targetId===site.anchor&&attestedChange(mira,x))??null;
   if(first){
    assert.ok(!s.agents.some(n=>n.discovery.observations[stock.id]));
    const eye=mira.position;
    const loc=Array.from({length:16},(_,j)=>({x:eye.x+46*Math.cos(j*Math.PI/8),y:eye.y+46*Math.sin(j*Math.PI/8)}))
     .find(p=>g.classify(p.x,p.y,CONFIG.playerRadius).reason==='dry-ground'&&g.lineOfSight(eye,p)&&
      plants.filter(plant=>plant!==stock).every(plant=>dist(p,plant.position)>42));
    if(loc){staged={t,id:stock.id,from:{...stock.position},loc,eye:{...eye},firstActionId:first.completion.eventId};stock.position={...loc};}
   }
  }
  s.elapsed+=CONFIG.fixedStep;rt.tick(CONFIG.fixedStep);
  for(const {actorId,capture:c} of rt.drainActionCapture()){
   assert.equal(c.counters.errors,0);assert.equal(c.counters.dropped,0);
   for(const row of c.rows)if(row.kind==='completion'||row.kind==='dispatch-return'){
    receipts.push({t,actorId,row});
    const request=row.normalizedRequest??row.request,key=actorId+'|'+row.token?.sequence;
    if(!verbs.includes(request?.type))continue;
    const n=s.agents.find(a=>a.id===actorId);
    if(row.kind==='dispatch-return'&&row.admitted)active.set(key,{t,actorId,request,start:view(n),dispatch:row});
    if(row.kind==='completion'&&active.has(key)){
     const at=active.get(key);active.delete(key);
     contact.push({...at,endTick:t,end:view(n),completion:row,liveExperiment:structuredClone(n.discovery.experiments.find(x=>x.actionId===row.eventId)??null),liveEvent:structuredClone(n.memory.experience.find(x=>x.id===row.eventId)??null)});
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
 w(arm+'.json',JSON.stringify({arm,staged,first,fired,gates,demotions,site,contact,menuViews,samples,receipts,choices,menus,attempts,effects,emissions},null,2)+'\n');
}finally{rt.dispose();}
