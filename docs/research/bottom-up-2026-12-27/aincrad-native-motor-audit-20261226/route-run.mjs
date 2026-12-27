import {bindMotorAudit} from './source/src/motor-audit.js';
import {bodySignals} from './source/src/interoception.js';
import {routeRank} from './route-rank.mjs';
import {createShadowMemory} from './shadow-memory.mjs';
import {routeOpportunity,verifyMove,same} from './route-proof.mjs';
import a from 'node:assert/strict';
import {readFileSync as r,writeFileSync as w} from 'node:fs';
import {perceive} from './source/src/perception.js';
import {createNpc} from './source/src/npc-state.js';
import {CONFIG} from './source/src/config.js';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState} from './source/src/ozark-save.js';
import {bindOzarkWorldAgent} from './source/src/ozark-agent-world.js';
import {PopulationRuntime} from './source/src/population.js';
const i=Number(process.argv[2]),site=JSON.parse(r('panel.json'))[i],seconds=180,mode=process.argv[3];
a.ok(['active','shadow'].includes(mode));
const g=createOzarkWorldGeometry(),s=createOzarkState(g,{communicationSeed:site.communication});
s.agents=s.agents.map(({id})=>Object.assign(createNpc({id,mode:'discovery',seed:site.seed}),{position:{...site[id]}}));s.npc=s.agents[0];s.agents.forEach(n=>bindOzarkWorldAgent(n,g,s));
const motorAudit=[],seenBlocks=new Map();
for(const n of s.agents)bindMotorAudit(n,x=>{if(x.kind==='timeout-block-offered'){const k=JSON.stringify([x.at,x.keys]);if(seenBlocks.get(n.id)===k)return;seenBlocks.set(n.id,k);}motorAudit.push(x);});
const contacts=[],rows=[],active=new Map(),requests=new Map(),verb=new Set(['strike','pull','grasp','inspect_object']);
const memories=new Map(),scope=new Map(),accepted=[],menus=[],decisions=[],moves=[],pending=new Map(),chosen=new Map(),inFlight=new Map(),proofDiagnostics=[],diagnosticsSeen=new Set();
const key=t=>JSON.stringify(t);let tick=0,gate=null;
function view(n){const p=perceive(n,s.environment);return {actor:n.id,epoch:n.epoch,elapsed:n.elapsed,scene:n.scene,position:{...n.position},objects:structuredClone(p.objects),inventory:[...p.inventory.items]};}
const hooks={
 observeLate(n,trace){
  a.ok(!pending.has(n.id));a.ok(trace.selected>=0&&trace.selected<trace.choices.length);
  const v=view(n),sc=scope.get(n.id),records=sc?.epoch===n.epoch?memories.get(n.id).inspect():[];
  const tried=[...new Set(Object.keys(n.discovery.trials||{}).map(k=>k.split('|')[0]))];
  const entry={t:tick,at:n.elapsed,view:v,records,tried,trace,scope:structuredClone(sc??null),body:bodySignals(n),lifecycle:n.lifecycle,physiology:structuredClone(n.physiology),foodEffects:structuredClone(n.discovery.effects)};
  const alternatives=trace.choices.flatMap((c,index)=>c.origin?[{index,source:c.origin.objectId,gap:trace.choices[trace.selected].score-c.score,...routeOpportunity(entry,c,DISCOVERY_RULES.reach)}]:[]);
  const proposal=gate?null:routeRank(entry,DISCOVERY_RULES.reach);
  const selected=proposal&&mode==='active'?proposal.index:entry.trace.selected;
  pending.set(n.id,{entry,alternatives,proposal,selected});
  if(proposal&&mode==='active')return proposal.index;
 },
 decision(n,d){
  decisions.push({t:tick,actor:n.id,at:n.elapsed,action:structuredClone(d.action),need:d.need});
  const p=pending.get(n.id);if(!p)return;pending.delete(n.id);
  const {entry,alternatives,proposal,selected}=p;const pick=entry.trace.choices[selected];
  a.equal(entry.at,n.elapsed);
  const actualMatch=same(d.action,pick.action);
  menus.push({...entry,alternatives,actual:structuredClone(d.action),actualMatch,need:d.need,selected});
  if(proposal&&!gate){gate={entry,proposal,selected,actual:structuredClone(d.action),actualMatch,need:d.need};}
  if(pick.origin&&actualMatch&&d.need==='understanding'){
   a.ok(!chosen.has(n.id));chosen.set(n.id,{entry,choice:pick,alternative:alternatives.find(x=>x.index===selected)});
  }
 }
};
const rt=new PopulationRuntime(s,{cardinal:false,experimentalDiscovery:hooks});rt.startActionCapture({capacity:256});
try{
 for(let t=1;t<=Math.round(seconds/CONFIG.fixedStep);t++){
  tick=t;s.elapsed+=CONFIG.fixedStep;rt.tick(CONFIG.fixedStep);
  for(const {actorId,capture:c} of rt.drainActionCapture()){
   a.equal(c.counters.errors,0);a.equal(c.counters.dropped,0);const n=s.agents.find(x=>x.id===actorId);
   if(n.proofRetentionError&&!diagnosticsSeen.has(actorId+'|'+n.proofRetentionError)){diagnosticsSeen.add(actorId+'|'+n.proofRetentionError);proofDiagnostics.push({t,actorId,error:n.proofRetentionError});}
   const prev=scope.get(actorId);if(!prev||prev.session!==c.session||prev.epoch!==n.epoch){memories.get(actorId)?.close();scope.set(actorId,{actor:actorId,session:c.session,epoch:n.epoch});memories.set(actorId,createShadowMemory(actorId,c.session,n.epoch));}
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
     if(active.has(k)){const at=active.get(k);active.delete(k);const contact={...at,endTick:t,end:view(n),completion:row,liveExperiment:structuredClone(n.discovery.experiments.find(x=>x.actionId===row.eventId)??null),liveEvent:structuredClone(n.memory.experience.find(x=>x.id===row.eventId)??null)};contacts.push(contact);const result=memories.get(actorId).receive(contact);if(result.ok)accepted.push({t,...result.record});}
     if(inFlight.has(k)){const m={...inFlight.get(k),endTick:t,end:view(n),completion:row};inFlight.delete(k);moves.push({...m,outcome:verifyMove(m,DISCOVERY_RULES.reach)});}
    }
   }
  }
  a.equal(pending.size,0);a.equal(chosen.size,0);
 }
 for(const m of inFlight.values())moves.push({...m,outcome:{reason:'horizon-censored'}});
 w(mode+'-'+i+'.json',JSON.stringify({site,seconds,contacts,rows,final:s.agents.map(n=>({id:n.id,epoch:n.epoch,elapsed:n.elapsed,position:n.position,physiology:n.physiology,inventory:n.inventory,discovery:n.discovery,experience:n.memory.experience})),accepted,menus,decisions,moves,proofDiagnostics,gate,motorAudit},null,2)+'\n');
}finally{rt.dispose();}
