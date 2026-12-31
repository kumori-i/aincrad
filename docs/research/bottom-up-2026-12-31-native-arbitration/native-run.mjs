import {createSocialObserver} from './social-observer.mjs';
import {candidate} from './decision-regulation.mjs';
import {arbitrate} from './arbitrate.mjs';
import {createTypedOutcomeMemory} from './typed-outcome.mjs';
import {createOutcomeMemory} from './native-counterevidence.mjs';
import {createShadowMemory} from './shadow-memory.mjs';
import {routeOpportunity,verifyMove,same} from './route-proof.mjs';
import a from 'node:assert/strict';
import {readFileSync as r,writeFileSync as w} from 'node:fs';
import {perceive,actorLineOfSight} from './source/src/perception.js';
import {createCarriedPresentation} from './carried-presentation.mjs';
import {sceneMotor,projectMotor} from './motor-presentation.mjs';
import {senseEcology,describeEcologyObject} from './source/src/ecology.js';
import {bodySignals} from './source/src/interoception.js';
import {isSleeping} from './source/src/biology.js';
import {NPC_RULES} from './source/src/config.js';
import {createNpc} from './source/src/npc-state.js';
import {CONFIG} from './source/src/config.js';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState} from './source/src/ozark-save.js';
import {bindOzarkWorldAgent} from './source/src/ozark-agent-world.js';
import {PopulationRuntime} from './source/src/population.js';
const i=Number(process.argv[2]),panel=process.argv[4],site=JSON.parse(r(panel+'-panel.json'))[i],seconds=180,mode=process.argv[3];
a.ok(['shadow','pressure','withheld','active'].includes(mode));
const g=createOzarkWorldGeometry(),s=createOzarkState(g,{communicationSeed:site.communication});
s.agents=s.agents.map(({id})=>Object.assign(createNpc({id,mode:'discovery',seed:site.seed}),{position:{...site[id]}}));s.npc=s.agents[0];s.agents.forEach(n=>bindOzarkWorldAgent(n,g,s));
const contacts=[],rows=[],active=new Map(),requests=new Map(),verb=new Set(['strike','pull','grasp','inspect_object']);
const outcomeMemories=new Map(),outcomeRecords=new Map(),typedMemories=new Map();
const memories=new Map(),scope=new Map(),accepted=[],menus=[],decisions=[],moves=[],pending=new Map(),chosen=new Map(),inFlight=new Map(),proofDiagnostics=[],diagnosticsSeen=new Set();
const key=t=>JSON.stringify(t);let tick=0,gate=null,proposal=null;
const social=new Map(s.agents.map(n=>[n.id,createSocialObserver(n.id)])),hypotheses=[];
const frames=[],menuBodies=[],presentation=createCarriedPresentation();
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function frame(n,t){
 const other=s.agents.find(o=>o!==n);
 const awake=n.lifecycle==='AWAKE'&&!isSleeping(n);
 const see=p=>awake&&dist(n.position,p)<=NPC_RULES.visionRadius&&actorLineOfSight(n,n.position,p);
 const peer=other.scene===n.scene&&see(other.position)?{id:other.id,position:{...other.position}}:null;
 const objects=peer?senseEcology(s.environment.ecology,n.position,n.scene,NPC_RULES.visionRadius).filter(o=>see(o.position)).map(o=>({id:o.id,scene:o.scene,position:{...o.position},appearance:{shape:o.appearance.shape,color:o.appearance.color,texture:o.appearance.texture},motion:o.motion,count:o.count})):[];
 return {t,actor:n.id,epoch:n.epoch,scene:n.scene,at:n.elapsed,position:{...n.position},awake,peer,objects,grips:peer?presentation.observe({observer:n,peer:other,awake,peerAwake:other.lifecycle==='AWAKE'&&!isSleeping(other),range:NPC_RULES.visionRadius,canSee:see}):null,
  ownMotor:projectMotor(n,n,sceneMotor(n,s.environment.ecology),NPC_RULES.visionRadius,see,{self:true}),
  peerMotor:projectMotor(n,other,sceneMotor(other,s.environment.ecology),NPC_RULES.visionRadius,see,{mask:mode==='masked'})};
}
function view(n){const p=perceive(n,s.environment);return {actor:n.id,epoch:n.epoch,elapsed:n.elapsed,scene:n.scene,position:{...n.position},objects:structuredClone(p.objects),inventory:[...p.inventory.items]};}
const hooks={
 chooseLate(n,cs,sequence,freeHand){
  if(gate)return undefined;
  const v=view(n),sc=scope.get(n.id),records=sc?.epoch===n.epoch?memories.get(n.id).inspect():[];
  const tried=[...new Set(Object.keys(n.discovery.trials||{}).map(k=>k.split('|')[0]))];
  const entry={t:tick,at:n.elapsed,view:v,records,tried,trace:{choices:cs.map(c=>({action:structuredClone(c.action),score:c.score})),selected:0,sequence,freeHand},body:bodySignals(n),lifecycle:n.lifecycle};
  const old=outcomeRecords.get(n.id)??[],typed=typedMemories.get(n.id)?.inspect()??[];
  const p=arbitrate(entry,old,typed,decisions,sc);
  if(p.reason!=='eligible')return undefined;
  a.equal(proposal,null);proposal={entry,proposal:p,old:structuredClone(old),typed,scope:sc};
  if(mode==='active')return p.index;
  if(mode==='pressure')return p.pressure.index;
  if(mode==='withheld'){
   a.equal(arbitrate(entry,old,[],decisions,sc).reason,'not-coeligible');
   return p.pressure.index;
  }
 },
 observeLate(n,trace){
  menuBodies.push({t:tick,actor:n.id,body:bodySignals(n),lifecycle:n.lifecycle});
  a.ok(!pending.has(n.id));a.ok(trace.selected>=0&&trace.selected<trace.choices.length);
  const v=view(n),sc=scope.get(n.id),records=sc?.epoch===n.epoch?memories.get(n.id).inspect():[];
  const tried=[...new Set(Object.keys(n.discovery.trials||{}).map(k=>k.split('|')[0]))];
  const entry={t:tick,at:n.elapsed,view:v,records,tried,trace};
  const alternatives=trace.choices.flatMap((c,index)=>c.origin?[{index,source:c.origin.objectId,gap:trace.choices[trace.selected].score-c.score,...routeOpportunity(entry,c,DISCOVERY_RULES.reach)}]:[]);
  pending.set(n.id,{entry,alternatives});
 },
 decision(n,d){
  decisions.push({t:tick,actor:n.id,epoch:n.epoch,at:n.elapsed,action:structuredClone(d.action),need:d.need});
  const p=pending.get(n.id);if(!p)return;pending.delete(n.id);
  const {entry,alternatives}=p;const pick=entry.trace.choices[entry.trace.selected];
  a.equal(entry.at,n.elapsed);
  const actualMatch=same(d.action,pick.action);
  menus.push({...entry,alternatives,actual:structuredClone(d.action),actualMatch,need:d.need});
  if(proposal){
   a.equal(proposal.entry.view.actor,n.id);a.equal(proposal.entry.t,tick);a.equal(gate,null);
   gate={...proposal,actual:structuredClone(d.action),need:d.need,selected:entry.trace.selected,actualMatch};
   proposal=null;
  }
  if(pick.origin&&actualMatch&&d.need==='understanding'){
   a.ok(!chosen.has(n.id));chosen.set(n.id,{entry,choice:pick,alternative:alternatives.find(x=>x.index===entry.trace.selected)});
  }
 }
};
const rt=new PopulationRuntime(s,{cardinal:false,experimentalDiscovery:hooks});rt.startActionCapture({capacity:256});
try{
 for(let t=1;t<=Math.round(seconds/CONFIG.fixedStep);t++){
  tick=t;s.elapsed+=CONFIG.fixedStep;rt.tick(CONFIG.fixedStep);
  presentation.update({actors:s.agents,materials:s.environment.ecology.materials,describe:(id,actorId)=>describeEcologyObject(s.environment.ecology,id,{actorId})});
  if(t%15===0)for(const n of s.agents)frames.push(frame(n,t));
  for(const {actorId,capture:c} of rt.drainActionCapture()){
   a.equal(c.counters.errors,0);a.equal(c.counters.dropped,0);const n=s.agents.find(x=>x.id===actorId);
   if(n.proofRetentionError&&!diagnosticsSeen.has(actorId+'|'+n.proofRetentionError)){diagnosticsSeen.add(actorId+'|'+n.proofRetentionError);proofDiagnostics.push({t,actorId,error:n.proofRetentionError});}
   const prev=scope.get(actorId);if(!prev||prev.session!==c.session||prev.epoch!==n.epoch){memories.get(actorId)?.close();scope.set(actorId,{actor:actorId,session:c.session,epoch:n.epoch});memories.set(actorId,createShadowMemory(actorId,c.session,n.epoch));outcomeMemories.get(actorId)?.close();outcomeMemories.set(actorId,createOutcomeMemory(actorId,c.session,n.epoch));outcomeRecords.set(actorId,[]);typedMemories.get(actorId)?.close();typedMemories.set(actorId,createTypedOutcomeMemory(actorId,c.session,n.epoch));}
   for(const row of c.rows){
    rows.push({t,actorId,row});const k=key(row.token);
    if(row.kind==='request'){requests.set(k,row);continue;}
    if(row.kind==='dispatch-return'){
     const request=requests.get(k);requests.delete(k);
     if(row.admitted&&verb.has(row.normalizedRequest?.type))active.set(k,{t,actorId,request:row.normalizedRequest,begin:request,dispatch:row,start:view(n)});
     const p=chosen.get(actorId);if(p){chosen.delete(actorId);a.equal(p.entry.t,t);a.ok(same(p.choice.action,row.normalizedRequest));const record={...p,begin:request,dispatch:row};if(row.admitted&&!row.threw)inFlight.set(k,record);else moves.push({...record,outcome:{reason:'not-admitted'}});}
    }
    if(row.kind==='censored'){active.delete(k);if(inFlight.has(k)){moves.push({...inFlight.get(k),outcome:{reason:'censored'}});inFlight.delete(k);}}
    if(row.kind==='completion'){
     if(active.has(k)){const at=active.get(k);active.delete(k);const contact={...at,endTick:t,end:view(n),completion:row,liveExperiment:structuredClone(n.discovery.experiments.find(x=>x.actionId===row.eventId)??null),liveEvent:structuredClone(n.memory.experience.find(x=>x.id===row.eventId)??null)};contacts.push(contact);const result=memories.get(actorId).receive(contact);if(result.ok)accepted.push({t,...result.record});typedMemories.get(actorId).receive(contact);const ox=outcomeMemories.get(actorId).receive(contact);if(ox.ok){const rec=outcomeRecords.get(actorId);rec.push({...ox.record,scene:contact.start.scene});if(rec.length>64)rec.shift();}}
     if(inFlight.has(k)){const m={...inFlight.get(k),endTick:t,end:view(n),completion:row};inFlight.delete(k);moves.push({...m,outcome:verifyMove(m,DISCOVERY_RULES.reach)});}
    }
   }
  }
  a.equal(pending.size,0);a.equal(chosen.size,0);a.equal(proposal,null);
  if(t%15===0)for(const f of frames.slice(-s.agents.length)){
   const actor=f.actor,seen=social.get(actor).step(f,contacts.filter(c=>c.actorId===actor),[...active.values()].filter(c=>c.actorId===actor));
   if(seen)hypotheses.push(seen);
  }
 }
 for(const m of inFlight.values())moves.push({...m,outcome:{reason:'horizon-censored'}});
 w(panel+'-'+mode+'-'+i+'.json',JSON.stringify({site,seconds,contacts,rows,final:s.agents.map(n=>({id:n.id,epoch:n.epoch,elapsed:n.elapsed,position:n.position,physiology:n.physiology,inventory:n.inventory,discovery:n.discovery,experience:n.memory.experience})),accepted,menus,decisions,moves,proofDiagnostics,frames,menuBodies,hypotheses,gate},null,2)+'\n');
}finally{rt.dispose();}
