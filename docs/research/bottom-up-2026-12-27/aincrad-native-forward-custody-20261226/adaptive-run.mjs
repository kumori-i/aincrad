import {createNativeAdaptive} from './native-adaptive.mjs';
import {bindResearchReversal} from './source/src/ecology.js';
import a from 'node:assert/strict';
import {readFileSync as r,writeFileSync as w} from 'node:fs';
import {perceive} from './source/src/perception.js';
import {createNpc} from './source/src/npc-state.js';
import {CONFIG} from './source/src/config.js';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState} from './source/src/ozark-save.js';
import {bindOzarkWorldAgent} from './source/src/ozark-agent-world.js';
import {PopulationRuntime} from './source/src/population.js';
const i=Number(process.argv[2]),site=JSON.parse(r('panel.json'))[i];
const mode=process.argv[3], seconds=Number(process.argv[4]||180),law=process.argv[5];
const g=createOzarkWorldGeometry(),s=createOzarkState(g,{communicationSeed:site.communication});
s.agents=s.agents.map(({id})=>Object.assign(createNpc({id,mode:'discovery',seed:site.seed}),{position:{...site[id]}}));
bindResearchReversal(s.environment.ecology,law==='reversed'?60:Infinity);
s.npc=s.agents[0];s.agents.forEach(n=>bindOzarkWorldAgent(n,g,s));
const contacts=[],rows=[],active=new Map(),requests=new Map(),verb=new Set(['strike','pull','grasp','inspect_object']);
const key=t=>JSON.stringify(t);
function view(n){const p=perceive(n,s.environment);return {actor:n.id,epoch:n.epoch,elapsed:n.elapsed,scene:n.scene,position:{...n.position},objects:structuredClone(p.objects),inventory:[...p.inventory.items]};}
const proofDiagnostics=[];const diagnosticsSeen=new Set();
const memories=new Map(),opportunities=[],decisions=[],accepted=[],contradictions=[],pending=new Map(),scope=new Map(),stats={optional:0,withMemory:0,reasons:{}};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let first=null,tick=0;
const hooks={
 chooseLate(n,cs,sequenceIndex,freeHandIndex){
  stats.optional++;const m=memories.get(n.id),sc=scope.get(n.id);
  if(!m||!sc||sc.epoch!==n.epoch||!m.inspect().revisions.length)return;
  stats.withMemory++;
  const sight=view(n);
  const rank=m.evaluate({...sc,elapsed:n.elapsed,scene:n.scene},cs,sight.objects);
  stats.reasons[rank.reason]=(stats.reasons[rank.reason]??0)+1;
  const proposal=rank.proposal;
  if(!proposal)return;
  const index=proposal.candidate.index;
  const previouslyTried=Object.keys(n.discovery.trials||{}).some(k=>k.startsWith(proposal.candidate.action.targetId+'|'));
  const eligible=index!==sequenceIndex&&index!==freeHandIndex&&['inspect_object','strike','grasp','pull'].includes(proposal.candidate.action.type);
  const entry={t:tick,at:n.elapsed,actor:n.id,proposal,previouslyTried,eligible,choices:structuredClone(cs),currentObjects:sight.objects,
     physiology:structuredClone(n.physiology),foodEffects:structuredClone(n.discovery.effects)};
  pending.set(n.id,entry);
  if(eligible&&!first&&mode==='active')return index;
  return undefined;
 },
 decision(n,d){const p=pending.get(n.id);if(p){a.equal(p.at,n.elapsed);const entry={...p,actual:structuredClone(d.action),need:d.need,baseMatched:same(d.action,p.proposal.base.action),candidateChosen:same(d.action,p.proposal.candidate.action)};opportunities.push(entry);if(p.eligible&&!first){a.equal(entry.candidateChosen,mode==='active');first=entry;}pending.delete(n.id);}}
};
const rt=new PopulationRuntime(s,{cardinal:false,...(mode!=='native'?{experimentalDiscovery:hooks}:{})});
rt.startActionCapture({capacity:256});
try{
 for(let t=1;t<=Math.round(seconds/CONFIG.fixedStep);t++){
  tick=t;s.elapsed+=CONFIG.fixedStep;rt.tick(CONFIG.fixedStep);
  for(const {actorId,capture:c} of rt.drainActionCapture()){
   a.equal(c.counters.errors,0);a.equal(c.counters.dropped,0);
   const n=s.agents.find(x=>x.id===actorId);
   if(n.proofRetentionError&&!diagnosticsSeen.has(actorId+'|'+n.proofRetentionError)){diagnosticsSeen.add(actorId+'|'+n.proofRetentionError);proofDiagnostics.push({t,actorId,error:n.proofRetentionError});}
   if(mode!=='native'){
    const prev=scope.get(actorId);
    if(!prev||prev.session!==c.session||prev.epoch!==n.epoch){
     memories.get(actorId)?.close();scope.set(actorId,{actor:actorId,session:c.session,epoch:n.epoch});
     memories.set(actorId,createNativeAdaptive(actorId,c.session,n.epoch));
    }
   }
   for(const row of c.rows){
    rows.push({t,actorId,row});
    const k=key(row.token);
    if(row.kind==='request'){requests.set(k,row);continue;}
    if(row.kind==='dispatch-return'){
     const request=requests.get(k);requests.delete(k);
     if(row.admitted&&verb.has(row.normalizedRequest?.type))active.set(k,{t,actorId,request:row.normalizedRequest,begin:request,dispatch:row,start:view(n)});
    }
    if(row.kind==='censored'){active.delete(k);}
    if(row.kind==='completion'&&active.has(k)){
     const at=active.get(k);active.delete(k);
     const contact={...at,endTick:t,end:view(n),completion:row,liveExperiment:structuredClone(n.discovery.experiments.find(x=>x.actionId===row.eventId)??null),liveEvent:structuredClone(n.memory.experience.find(x=>x.id===row.eventId)??null)};
     contacts.push(contact);
     if(mode!=='native'){const result=memories.get(actorId).receive(contact);if(result.ok){accepted.push({t,...result.record});if(result.contradiction)contradictions.push({t,record:result.record,prior:result.contradiction});}}
    }
   }
  }
 }
 a.equal(pending.size,0);
 w(law+'-'+mode+'-'+i+'.json',JSON.stringify({site,seconds,contacts,rows,final:s.agents.map(n=>({id:n.id,epoch:n.epoch,elapsed:n.elapsed,position:n.position,physiology:n.physiology,inventory:n.inventory,discovery:n.discovery,experience:n.memory.experience})),stats,accepted,contradictions,opportunities,first,proofDiagnostics,retained:[...memories].map(([id,m])=>[id,m.inspect()])},null,2)+'\n');
}finally{rt.dispose();}
