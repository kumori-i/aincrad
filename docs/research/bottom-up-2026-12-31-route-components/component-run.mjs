import {createRouteComponentMemory} from './route-component-memory.mjs';
import {routeQuery} from './native-route-port.mjs';
import {attestComponents} from './native-component-port.mjs';
import {componentPreference} from './component-preference.mjs';
import {formBodyIntention} from './body-intention.mjs';
import {intentOpportunity} from './intent-opportunity.mjs';
import {bodyOpportunity} from './body-relevance-opportunity.mjs';
import {createBodyChainMemory} from './body-chain-memory.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {cue} from './peer-cue.mjs';
import {createLiveBodyChainCollector} from './live-body-chain.mjs';
import {createLifetimeLearner} from './lifetime-learner.mjs';
import {outcomes,attest} from './native-prediction-port.mjs';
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
const i=Number(process.argv[2]),panel=process.argv[4],site=JSON.parse(r(panel+'-panel.json'))[i],seconds=Number(process.argv[5]),mode=process.argv[3];
a.ok(['component-active','component-withheld'].includes(mode));a.equal(seconds,360);
const g=createOzarkWorldGeometry(),s=createOzarkState(g,{communicationSeed:site.communication});
s.agents=s.agents.map(({id})=>Object.assign(createNpc({id,mode:'discovery',seed:site.seed}),{position:{...site[id]}}));s.npc=s.agents[0];s.agents.forEach(n=>bindOzarkWorldAgent(n,g,s));
const contacts=[],rows=[],active=new Map(),requests=new Map(),verb=new Set(['strike','pull','grasp','inspect_object']);
const learners=new Map(),chain=new Map(),chainReceipts=[],chainQueries=[],chainEnded=[],proposals=[],forecasts=[],stateHypotheses=[],bodySamples=[];
const memories=new Map(),scope=new Map(),accepted=[],menus=[],decisions=[],moves=[],pending=new Map(),chosen=new Map(),inFlight=new Map(),proofDiagnostics=[],diagnosticsSeen=new Set();
const key=t=>JSON.stringify(t);let tick=0,proposal=null;const bodyProposals=[],acquisitions=[],intentions=new Map(),intentionEvents=[];const routeLearners=new Map(),routeEpisodes=new Map(),frontierMenus=[],frontierPending=new Map(),routeFeedback=[],routePlans=new Map(),routePlanDiagnostics=[];
const hypotheses=[];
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
 chooseCareFrontier(n,choices){
  a(!frontierPending.has(n.id));
  const sc=scope.get(n.id),v=view(n),model=routeLearners.get(n.id);
  const z=componentPreference(choices,sc,v,model);
  const selected=mode==='component-active'&&z.reason==='eligible'?z.index:0;
  frontierPending.set(n.id,{t:tick,actor:n.id,at:n.elapsed,scene:n.scene,epoch:n.epoch,body:bodySignals(n),choices:structuredClone(choices),proposal:z,selected,scope:sc??null,position:v.position});
  return selected;
 },
 performed(n,action,performed,active){
  if(action.type==='move'&&action.duration===undefined&&performed?.ok===true&&performed.code==='STARTED'&&active&&active.request.type==='move'&&active.index===0&&Array.isArray(active.route)){
   routePlans.set(n.id+'|'+tick,{actor:n.id,epoch:n.epoch,scene:n.scene,at:n.elapsed,position:{...n.position},request:structuredClone(active.request),index:active.index,path:structuredClone(active.route)});
  }
 },
 chooseLate(n,cs,sequence,freeHand){
  const v=view(n),sc=scope.get(n.id),records=sc?.epoch===n.epoch?memories.get(n.id).inspect():[];
  const tried=[...new Set(Object.keys(n.discovery.trials||{}).map(k=>k.split('|')[0]))];
  const entry={t:tick,at:n.elapsed,view:v,records,tried,trace:{choices:cs.map(c=>({action:structuredClone(c.action),score:c.score,origin:structuredClone(c.origin??null)})),selected:0,sequence,freeHand},body:bodySignals(n),lifecycle:n.lifecycle};
  if(!sc||!chain.has(n.id))return undefined;
  const mem=chain.get(n.id),owned=mem.inspect(),prior=createBodyChainMemory(sc.actor,sc.session,sc.epoch,(_,r)=>r);
  for(const r of owned)a.deepEqual(prior.receive(r),r);
  const history=decisions.filter(d=>d.actor===n.id&&d.epoch===n.epoch&&d.t<tick).slice(-512);
  const own=learners.get(n.id).inspect();
  const kinds=['acquisition','continuation'];
  const candidates=kinds.map(kind=>({kind,...bodyOpportunity({...entry,actualMatch:true,need:'understanding'},sc,prior,own,history,acquisitions,kind)}));
  const incumbent=candidates.find(p=>p.reason==='eligible');
  const intention=mode==='intent-active'?intentOpportunity(entry,sc,prior,own,history,intentions.get(n.id)):null;
  const p=incumbent??(intention?.reason==='eligible'?{kind:'intention',...intention}:null);
  if(!p)return undefined;
  a.equal(proposal,null);proposal={t:tick,actor:n.id,epoch:n.epoch,scene:v.scene,at:n.elapsed,scope:sc,base:entry.trace.choices[0],proposal:p,prior:owned};
  return p.index;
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
  const event={t:tick,actor:n.id,epoch:n.epoch,at:n.elapsed,action:structuredClone(d.action),need:d.need};decisions.push(event);learners.get(n.id)?.noteDecision(event);
  const care=frontierPending.get(n.id);
  if(care){frontierPending.delete(n.id);a.equal(care.t,tick);a.equal(d.need,'water');frontierMenus.push({...care,actual:structuredClone(d.action),actualMatch:d.action.type==='move'&&same(d.action.target,care.choices[care.selected].target)&&d.action.duration===undefined});}
  const p=pending.get(n.id);if(!p)return;pending.delete(n.id);
  const {entry,alternatives}=p;const pick=entry.trace.choices[entry.trace.selected];
  a.equal(entry.at,n.elapsed);
  const actualMatch=same(d.action,pick.action);
  menus.push({...entry,alternatives,actual:structuredClone(d.action),actualMatch,need:d.need});
  if(proposal){
   a.equal(proposal.actor,n.id);a.equal(proposal.t,tick);
   a.ok(actualMatch&&d.need==='understanding');a.equal(entry.trace.selected,proposal.proposal.index);
   proposals.push({...proposal,actual:structuredClone(d.action),need:d.need,selected:entry.trace.selected,actualMatch});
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
   const prev=scope.get(actorId);if(!prev||prev.session!==c.session||prev.epoch!==n.epoch){intentions.delete(actorId);routeLearners.get(actorId)?.close();routeLearners.set(actorId,createRouteComponentMemory(actorId,c.session,n.epoch,attestComponents));memories.get(actorId)?.close();scope.set(actorId,{actor:actorId,session:c.session,epoch:n.epoch});memories.set(actorId,createShadowMemory(actorId,c.session,n.epoch));learners.get(actorId)?.close();const learner=createLifetimeLearner(actorId,c.session,n.epoch,{peerEnabled:mode!=='peer-withheld'});learners.set(actorId,learner);const oldChain=chain.get(actorId);if(oldChain){chainEnded.push({actor:actorId,t,stats:oldChain.stats(),records:oldChain.inspect()});oldChain.close();}chain.set(actorId,createLiveBodyChainCollector(actorId,c.session,n.epoch));for(const d of decisions.filter(d=>d.t===t&&d.actor===actorId&&d.epoch===n.epoch))learner.noteDecision(d);}
   for(const row of c.rows){
    rows.push({t,actorId,row});chain.get(actorId).capture({t,actorId,row});const k=key(row.token);
    if(row.kind==='request'){requests.set(k,row);continue;}
    if(row.kind==='dispatch-return'){
     const request=requests.get(k);requests.delete(k);
     if(routeQuery({begin:request,dispatch:row})){
      const plan=routePlans.get(actorId+'|'+tick);routePlans.delete(actorId+'|'+tick);
      if(plan)routeEpisodes.set(k,{begin:request,dispatch:row,t,plan});else routePlanDiagnostics.push({t,actor:actorId,reason:'missing-admitted-plan'});
      const menu=frontierMenus.findLast(m=>m.t===tick&&m.actor===actorId&&m.actualMatch);
      if(menu&&plan){menu.actualPath=plan.path;menu.planMatch=same(menu.choices[menu.selected].outPath,plan.path);}
     }
     if(row.admitted&&verb.has(row.normalizedRequest?.type)){const c={t,actorId,request:row.normalizedRequest,begin:request,dispatch:row,start:view(n)};active.set(k,c);const f=learners.get(actorId).forecast(c);if(f)forecasts.push({t,actorId,token:row.token,...f});const z=chain.get(actorId).expect(c.start,c.request);if(z){const supported=z.paths.some(p=>Object.values(p.effects).some(e=>e.reason==='conditional-relief'));chainQueries.push({t,actorId,token:row.token,at:c.start.elapsed,scene:c.start.scene,source:c.request.targetId,motor:c.request.type,body:bodySignals(n),supported,expectation:z,...(supported?{prior:chain.get(actorId).inspect()}:{} )});}}
     const p=chosen.get(actorId);if(p){chosen.delete(actorId);a.equal(p.entry.t,t);a.ok(same(p.choice.action,row.normalizedRequest));const record={...p,begin:request,dispatch:row};if(row.admitted&&!row.threw)inFlight.set(k,record);else moves.push({...record,outcome:{reason:'not-admitted'}});}
    }
    if(row.kind==='censored'){routeEpisodes.delete(k);active.delete(k);if(inFlight.has(k)){moves.push({...inFlight.get(k),outcome:{reason:'censored'}});inFlight.delete(k);}}
    if(row.kind==='completion'){
     const route=routeEpisodes.get(k);if(route){routeEpisodes.delete(k);const event=structuredClone(n.memory.experience.find(e=>e.id===row.eventId)??null);
       const outcome=routeLearners.get(actorId).receive({...route,completion:row,event});if(outcome)routeFeedback.push({t,actor:actorId,outcome,plan:route.plan.path});else routePlanDiagnostics.push({t,actor:actorId,reason:'unqualified-components',code:row.result.code});}
     if(active.has(k)){const at=active.get(k);active.delete(k);const contact={...at,endTick:t,end:view(n),completion:row,liveExperiment:structuredClone(n.discovery.experiments.find(x=>x.actionId===row.eventId)??null),liveEvent:structuredClone(n.memory.experience.find(x=>x.id===row.eventId)??null)};contacts.push(contact);const result=memories.get(actorId).receive(contact);if(result.ok)accepted.push({t,...result.record});learners.get(actorId).receive(contact);chain.get(actorId).contact(contact);
 const p=classifyTypedOutcome(actorId,contact),o=p.ok&&(p.effect==='material-detached'?p.evidence.successor:p.effect==='custody-acquired'?p.evidence.sourceAfter:null);
 if(o&&cue(o)&&cue(p.evidence.sourceBefore)&&contact.end.inventory.includes(o.id)){
  const acq={...scope.get(actorId),scene:contact.start.scene,sourceTarget:contact.request.targetId,sourceCue:cue(p.evidence.sourceBefore),firstMotor:contact.request.type,firstEvent:p.eventId,outputTarget:o.id,outputCue:cue(o),acquiredAt:p.clock.endedAt,completedTick:t};acquisitions.push(acq);
  const plan=proposals.find(z=>z.t===contact.t&&z.actor===actorId&&z.proposal.kind==='acquisition');
  const intention=formBodyIntention(scope.get(actorId),plan,acq);
  if(intention){intentionEvents.push({t,actor:actorId,intention});if(mode==='intent-active')intentions.set(actorId,intention);}
 }}
     if(inFlight.has(k)){const m={...inFlight.get(k),endTick:t,end:view(n),completion:row};inFlight.delete(k);moves.push({...m,outcome:verifyMove(m,DISCOVERY_RULES.reach)});}
    }
   }
  }
  for(const n of s.agents){const records=chain.get(n.id)?.observe(n)??[];for(const record of records)chainReceipts.push({t,record});}
  a.equal(pending.size,0);a.equal(chosen.size,0);a.equal(proposal,null);a.equal(frontierPending.size,0);
  if(t%15===0)for(const f of frames.slice(-s.agents.length)){
   const actor=f.actor,learner=learners.get(actor),result=learner?.step(f,[...active.values()].filter(c=>c.actorId===actor&&c.begin.token.epoch===f.epoch));
   if(result?.observed)hypotheses.push(result.observed);
   if(result?.state?.reason==='visible-custody-transition')stateHypotheses.push(result.state);
  }
  if(t%3600===0)console.error(mode,Math.round(t/60),'sim seconds');
  if(t%600===0)for(const n of s.agents)bodySamples.push({t,actor:n.id,epoch:n.epoch,lifecycle:n.lifecycle,body:bodySignals(n),physiology:structuredClone(n.physiology),position:{...n.position}});
 }
 for(const m of inFlight.values())moves.push({...m,outcome:{reason:'horizon-censored'}});
 w(panel+'-'+mode+'-'+i+'.json',JSON.stringify({site,seconds,contacts,rows,final:s.agents.map(n=>({id:n.id,epoch:n.epoch,elapsed:n.elapsed,position:n.position,physiology:n.physiology,inventory:n.inventory,discovery:n.discovery,experience:n.memory.experience})),accepted,menus,decisions,moves,proofDiagnostics,frames,menuBodies,hypotheses,stateHypotheses,proposals,forecasts,bodySamples,chainReceipts,chainQueries,chainEnded,intentionEvents,frontierMenus,routeFeedback,routePlanDiagnostics,chainStats:Object.fromEntries([...chain].map(([actor,l])=>[actor,{stats:l.stats(),records:l.inspect()}])),learnerStats:Object.fromEntries([...learners].map(([actor,l])=>[actor,l.stats()]))},null,2)+'\n');
}finally{rt.dispose();}
