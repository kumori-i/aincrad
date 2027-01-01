import {directedInquiry} from './directed-inquiry.mjs';
import {observedChange} from './peer-cue.mjs';
import {createHash} from 'node:crypto';
import {createOzarkEcology,validateOzarkEcology} from './source/src/ozark-ecology.js';
import {attestMotionCustody} from './native-motion-custody.mjs';
import {createNativeAdmission} from './native-admission-port.mjs';
import {admissionOpportunity} from './admission-opportunity.mjs';
import {subscribeConsumption} from './source/src/consumption-events.js';
import {agencyInquiry} from './agency-inquiry.mjs';
import {createNativeGenome} from './native-genome-port.mjs';
import {attentionOpportunity} from './curiosity-attention.mjs';
import {formBodyIntention} from './body-intention.mjs';
import {intentOpportunity} from './intent-opportunity.mjs';
import {bodyOpportunity} from './body-relevance-opportunity.mjs';
import {createBodyChainMemory} from './body-chain-memory.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {cue} from './peer-cue.mjs';
import {outcomes,attest} from './native-prediction-port.mjs';
import {routeOpportunity,verifyMove,same} from './route-proof.mjs';
import a from 'node:assert/strict';
import {readFileSync as r,writeFileSync as w} from 'node:fs';
import {perceive,actorLineOfSight} from './source/src/perception.js';
import {createCarriedPresentation} from './carried-presentation.mjs';
import {sceneMotor,projectMotor,sceneLocalContact,projectLocalContact} from './motor-presentation.mjs';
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
a.ok(['directed-shadow','directed-active'].includes(mode));a.equal(i,1);a.ok(Number.isSafeInteger(i)&&i>=0&&!!site);a.equal(seconds,480);const activation=process.argv[6];a.equal(activation,'shadow');
const g=createOzarkWorldGeometry(),s=createOzarkState(g,{communicationSeed:site.communication});
a.ok([74194,74195,74196,74197].includes(site.ecologySeed));
const eco=createOzarkEcology(g,site.ecologySeed,0,{finiteAquatic:true}),digest=createHash('sha256').update(JSON.stringify(eco)).digest('hex');a.equal(digest,site.ecologyDigest);validateOzarkEcology(eco,g,{seed:site.ecologySeed,elapsed:0,finiteAquatic:true});a.equal(createHash('sha256').update(JSON.stringify(eco)).digest('hex'),digest);s.environment.ecology=eco;
s.agents=s.agents.map(({id})=>Object.assign(createNpc({id,mode:'discovery',seed:site.seed}),{position:{...site[id]}}));s.npc=s.agents[0];s.agents.forEach(n=>bindOzarkWorldAgent(n,g,s));
const lineageReceipts=[],lineageOrigins=[],lineageWindows=[],lineageActive=new Map(),lineageOriginMap=new Map(),lineageLoose=new Map();
const contacts=[],rows=[],active=new Map(),requests=new Map(),verb=new Set(['strike','pull','grasp','inspect_object']);
const genome=createNativeGenome({peerEnabled:mode!=='peer-withheld',agencyEnabled:true,radialEnabled:true,socialEnabled:true,appraisalEnabled:true,expressionEnabled:true,consolidationEnabled:true});
const admission=new Map(),admissionAccepted=[],motionSamples=new Map(),motionReceipts=[];
const learners=new Map(),chain=new Map(),chainReceipts=[],chainQueries=[],chainEnded=[],proposals=[],forecasts=[],stateHypotheses=[],bodySamples=[];
const memories=new Map(),scope=new Map(),accepted=[],menus=[],decisions=[],moves=[],pending=new Map(),chosen=new Map(),inFlight=new Map(),proofDiagnostics=[],diagnosticsSeen=new Set();
const key=t=>JSON.stringify(t);let tick=0,proposal=null;const bodyProposals=[],acquisitions=[],intentionEvents=[],waterEndpoints=[],waterFeedback=[],waterSeen=new Set();
const hypotheses=[],agencyOnsets=[],agencyEnded=[],agencyOffers=[],agencyUsed=new Map();let agencyPending=null;
const frames=[],menuBodies=[],presentation=createCarriedPresentation(),radialLearned=[],radialFull=[],radialPrefix=[],socialPredictions=[],socialRegistered=[],socialObserved=[],appraisalEvents=[],expressionObservations=[],expressionCalibrations=[],expressionWitnesses=[],archiveForecasts=[];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function frame(n,t){
 const other=s.agents.find(o=>o!==n);
 const awake=n.lifecycle==='AWAKE'&&!isSleeping(n);
 const see=p=>awake&&dist(n.position,p)<=NPC_RULES.visionRadius&&actorLineOfSight(n,n.position,p);
 const peer=other.scene===n.scene&&see(other.position)?{id:other.id,position:{...other.position}}:null;
 const objects=peer?senseEcology(s.environment.ecology,n.position,n.scene,NPC_RULES.visionRadius).filter(o=>see(o.position)).map(o=>({id:o.id,scene:o.scene,position:{...o.position},appearance:{shape:o.appearance.shape,color:o.appearance.color,texture:o.appearance.texture},motion:o.motion,count:o.count})):[];
 return {t,actor:n.id,epoch:n.epoch,scene:n.scene,at:n.elapsed,position:{...n.position},awake,peer,objects,grips:peer?presentation.observe({observer:n,peer:other,awake,peerAwake:other.lifecycle==='AWAKE'&&!isSleeping(other),range:NPC_RULES.visionRadius,canSee:see}):null,
  ownMotor:projectMotor(n,n,sceneMotor(n,s.environment.ecology),NPC_RULES.visionRadius,see,{self:true}),
  peerMotor:projectMotor(n,other,sceneMotor(other,s.environment.ecology),NPC_RULES.visionRadius,see,{mask:mode==='masked'}),
  ownLocalContact:projectLocalContact(n,n,sceneLocalContact(n,s.environment.ecology),NPC_RULES.visionRadius,see,{self:true}),
  peerLocalContact:projectLocalContact(n,other,sceneLocalContact(other,s.environment.ecology),NPC_RULES.visionRadius,see,{mask:mode==='masked'})};
}
function view(n){const p=perceive(n,s.environment);return {actor:n.id,epoch:n.epoch,elapsed:n.elapsed,scene:n.scene,position:{...n.position},objects:structuredClone(p.objects),inventory:[...p.inventory.items]};}
const directedFull=[],directedPrefix=[],directedChanges=[],directedOffers=[];
let directedPending=null,directedActivated=false;const directedSelection=mode==='directed-active'?JSON.parse(r('../directed-selection.json')):null;
const hooks={
 chooseAmbient(n,cs,sequence,freeHand){
  if(proposal||agencyPending)return undefined;
  const sc=scope.get(n.id),v=view(n);if(!sc||sc.epoch!==n.epoch)return undefined;
  const body=bodySignals(n),recordScope={...sc,scene:v.scene},own=memories.get(n.id)?.inspect()??[];
  const entry={t:tick,at:n.elapsed,view:v,records:own,trace:{choices:cs,selected:0,sequence,freeHand},body,lifecycle:n.lifecycle,need:'understanding'};
  const visible=directedChanges.filter(x=>x.observer===n.id&&x.epoch===n.epoch&&x.scene===v.scene).slice(-64);
  const q=directedInquiry(entry,recordScope,visible,decisions);
  if(q.reason!=='eligible')return undefined;
  a.equal(directedPending,null);
  const x={t:tick,actor:n.id,at:n.elapsed,scope:recordScope,body,proposal:q};
  if(directedSelection&&tick===directedSelection.t&&n.id===directedSelection.actor&&!directedActivated){a.deepEqual(x,directedSelection);directedActivated=true;x.activated=true;}
  directedPending=x;return x.activated?q.index:undefined;
 },
 chooseAgency(n,choices,sequence,freeHand){
  const sc=scope.get(n.id);if(!sc||sc.epoch!==n.epoch)return undefined;
  const v=view(n),usedKey=JSON.stringify([sc.actor,sc.session,sc.epoch]),used=agencyUsed.get(usedKey)??new Set();agencyUsed.set(usedKey,used);
  const records=memories.get(n.id)?.inspect()??[],entry={t:tick,at:n.elapsed,view:v,records,trace:{choices,selected:0,sequence,freeHand},actualMatch:true,need:'understanding'},onsets=agencyOnsets.filter(e=>e.session===sc.session&&e.epoch===sc.epoch);
  const z=agencyInquiry(entry,bodySignals(n),n.lifecycle,onsets,decisions,used,intentionEvents);
  if(z.reason!=='eligible')return undefined;
  a.equal(agencyPending,null);used.add(z.signal.id);agencyPending={t:tick,actor:n.id,scope:sc,body:bodySignals(n),base:choices[0],offer:z,activation};return activation==='active'?z.index:undefined;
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
  const body=candidates.find(p=>p.reason==='eligible');
  const intention=intentOpportunity(entry,sc,prior,own,history,genome.get(n.id)?.getIntention());
  const lifetime=learners.get(n.id).propose(entry),attention=attentionOpportunity(entry,learners.get(n.id),sc,history);
  const p=genome.choose(entry.trace,{body,intention,lifetime,attention});
  if(p.reason!=='eligible')return undefined;
  a.equal(proposal,null);proposal={t:tick,actor:n.id,epoch:n.epoch,scene:v.scene,at:n.elapsed,scope:sc,base:entry.trace.choices[0],proposal:p,prior:owned,priorOutcomes:own};
  if(mode==='unified-active')return p.index;
 },
 chooseAdmission(n,cs,sequence,freeHand){
  if(proposal||agencyPending)return undefined;
  const v=view(n),sc=scope.get(n.id),model=admission.get(n.id);
  if(!sc||!model||sc.epoch!==n.epoch)return undefined;
  const recordScope={...sc,scene:v.scene},entry={t:tick,at:n.elapsed,view:v,records:memories.get(n.id).inspect(),trace:{choices:cs,selected:0,sequence,freeHand},body:bodySignals(n),lifecycle:n.lifecycle};
  const p=admissionOpportunity(entry,recordScope,model,decisions.filter(d=>d.actor===n.id&&d.epoch===n.epoch&&d.t<tick));
  if(p.reason!=='eligible')return undefined;
  a.equal(proposal,null);proposal={t:tick,actor:n.id,epoch:n.epoch,scene:v.scene,at:n.elapsed,scope:sc,base:entry.trace.choices[0],proposal:{...p,kind:'admission-reuse',assemblyModule:'admission'},prior:chain.get(n.id).inspect(),priorOutcomes:learners.get(n.id).inspect()};
  return mode==='admission-active'?p.index:undefined;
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
  const event={t:tick,actor:n.id,epoch:n.epoch,at:n.elapsed,action:structuredClone(d.action),need:d.need};decisions.push(event);
  if(agencyPending){a.equal(agencyPending.t,tick);a.equal(agencyPending.actor,n.id);const expected=activation==='active'?agencyPending.offer.choice.action:agencyPending.base.action;
   a.deepEqual(d.action,expected);a.equal(d.need,'understanding');agencyOffers.push({...agencyPending,actual:structuredClone(d.action)});agencyPending=null;}
learners.get(n.id)?.noteDecision(event);learners.get(n.id)?.agency?.decision(event);learners.get(n.id)?.social?.noteDecision(event);
  const p=pending.get(n.id);if(!p)return;pending.delete(n.id);
  const {entry,alternatives}=p;const pick=entry.trace.choices[entry.trace.selected];
  if(directedPending){a.equal(directedPending.t,tick);a.equal(directedPending.actor,n.id);directedOffers.push({...directedPending,actual:structuredClone(d.action),need:d.need,selected:entry.trace.selected});directedPending=null;}
  a.equal(entry.at,n.elapsed);
  const actualMatch=same(d.action,pick.action);
  menus.push({...entry,alternatives,actual:structuredClone(d.action),actualMatch,need:d.need});
  if(proposal){
   a.equal(proposal.actor,n.id);a.equal(proposal.t,tick);
   a.ok(actualMatch&&d.need==='understanding');a.equal(entry.trace.selected,mode==='admission-active'&&proposal.proposal.kind==='admission-reuse'?proposal.proposal.index:0);
   proposals.push({...proposal,actual:structuredClone(d.action),need:d.need,selected:entry.trace.selected,actualMatch});
   proposal=null;
  }
  if(pick.origin&&actualMatch&&d.need==='understanding'){
   a.ok(!chosen.has(n.id));chosen.set(n.id,{entry,choice:pick,alternative:alternatives.find(x=>x.index===entry.trace.selected)});
  }
 }
};
const rt=new PopulationRuntime(s,{cardinal:false,experimentalDiscovery:hooks});rt.startActionCapture({capacity:256});
const stopExpressionWitness=subscribeConsumption(s.environment.ecology,event=>{
 for(const n of s.agents){
  const sc=scope.get(n.id),expression=learners.get(n.id)?.expression;
  if(!sc||!expression||n.lifecycle!=='AWAKE'||isSleeping(n)||event.actorId===n.id||event.scene!==n.scene||event.source.scene!==n.scene)continue;
  if([event.actorPosition,event.source.position].some(p=>dist(n.position,p)>NPC_RULES.visionRadius||!actorLineOfSight(n,n.position,p)))continue;
  const c=cue(event.source);if(!c)continue;const witness={...sc,scene:n.scene,peer:event.actorId,sourceTarget:event.source.id,sourceCue:c,at:n.elapsed};
  const res=expression.witness(witness);if(res)expressionWitnesses.push({t:tick,actor:n.id,...res});
 }
});
try{
 for(let t=1;t<=Math.round(seconds/CONFIG.fixedStep);t++){
  tick=t;s.elapsed+=CONFIG.fixedStep;rt.tick(CONFIG.fixedStep);
  presentation.update({actors:s.agents,materials:s.environment.ecology.materials,describe:(id,actorId)=>describeEcologyObject(s.environment.ecology,id,{actorId})});
  if(t%15===0)for(const n of s.agents)frames.push(frame(n,t));
  for(const {actorId,capture:c} of rt.drainActionCapture()){
   a.equal(c.counters.errors,0);a.equal(c.counters.dropped,0);const n=s.agents.find(x=>x.id===actorId);
   if(n.proofRetentionError&&!diagnosticsSeen.has(actorId+'|'+n.proofRetentionError)){diagnosticsSeen.add(actorId+'|'+n.proofRetentionError);proofDiagnostics.push({t,actorId,error:n.proofRetentionError});}
   const prev=scope.get(actorId);if(!prev||prev.session!==c.session||prev.epoch!==n.epoch){const oldChain=chain.get(actorId);if(oldChain)chainEnded.push({actor:actorId,t,stats:oldChain.stats(),records:oldChain.inspect()});const oldAgency=learners.get(actorId)?.agency;if(oldAgency)agencyEnded.push({actor:actorId,t,stats:oldAgency.stats(),records:oldAgency.inspect()});
      const individual=genome.open({actor:actorId,session:c.session,epoch:n.epoch});scope.set(actorId,individual.scope);admission.get(actorId)?.close();admission.set(actorId,createNativeAdmission({...individual.scope,scene:n.scene}));
      memories.set(actorId,individual.proof);const learner=individual.lifetime;learners.set(actorId,learner);chain.set(actorId,individual.body);for(const d of decisions.filter(d=>d.t===t&&d.actor===actorId&&d.epoch===n.epoch)){learner.noteDecision(d);learner.agency?.decision(d);learner.social?.noteDecision(d);}}
   for(const row of c.rows){
    learners.get(actorId)?.agency?.capture({t,actorId,row});learners.get(actorId)?.social?.capture({t,actorId,row});
    rows.push({t,actorId,row});chain.get(actorId).capture({t,actorId,row});const k=key(row.token);
    if(row.kind==='request'){requests.set(k,row);continue;}
    if(row.kind==='dispatch-return'){
     const request=requests.get(k);requests.delete(k);
     if(row.admitted&&['release','sample'].includes(row.normalizedRequest?.type))lineageActive.set(k,{t,actorId,request:row.normalizedRequest,begin:request,dispatch:row,start:view(n)});
     if(row.admitted&&row.normalizedRequest?.type==='grasp'){
      const lk=key([actorId,row.token.epoch,row.normalizedRequest.targetId]),q=lineageLoose.get(lk);
      if(q){q.graspDispatch={t,token:structuredClone(row.token),view:view(n)};lineageLoose.delete(lk);}
     }

     if(row.admitted&&verb.has(row.normalizedRequest?.type)){const c={t,actorId,request:row.normalizedRequest,begin:request,dispatch:row,start:view(n)};active.set(k,c);const f=learners.get(actorId).forecast(c);if(f){forecasts.push({t,actorId,token:row.token,...f});learners.get(actorId)?.appraisal?.forecast(f,row.token);}const cf=learners.get(actorId)?.consolidation?.forecast(c);if(cf)archiveForecasts.push({t,actorId,token:row.token,...cf});const z=chain.get(actorId).expect(c.start,c.request);if(z){const supported=z.paths.some(p=>Object.values(p.effects).some(e=>e.reason==='conditional-relief'));chainQueries.push({t,actorId,token:row.token,at:c.start.elapsed,scene:c.start.scene,source:c.request.targetId,motor:c.request.type,body:bodySignals(n),supported,expectation:z,...(supported?{prior:chain.get(actorId).inspect()}:{} )});}}
     const p=chosen.get(actorId);if(p){chosen.delete(actorId);a.equal(p.entry.t,t);a.ok(same(p.choice.action,row.normalizedRequest));const record={...p,begin:request,dispatch:row};if(row.admitted&&!row.threw)inFlight.set(k,record);else moves.push({...record,outcome:{reason:'not-admitted'}});}
    }
    if(row.kind==='censored'){lineageActive.delete(k);motionSamples.delete(k);learners.get(actorId)?.appraisal?.censored(row.token);active.delete(k);if(inFlight.has(k)){moves.push({...inFlight.get(k),outcome:{reason:'censored'}});inFlight.delete(k);}}
    if(row.kind==='completion'){
     if(lineageActive.has(k)){
      const x=lineageActive.get(k);lineageActive.delete(k);
      const c={...x,endTick:t,end:view(n),completion:row,liveExperiment:structuredClone(n.discovery.experiments.find(e=>e.actionId===row.eventId)??null),liveEvent:structuredClone(n.memory.experience.find(e=>e.id===row.eventId)??null)};
      lineageReceipts.push(c);
      const lk=key([actorId,row.token.epoch,row.request.targetId]),origin=lineageOriginMap.get(lk);
      if(row.request.type==='release'&&row.result.ok&&origin){const q={actor:actorId,epoch:row.token.epoch,session:row.token.session,target:row.request.targetId,origin,releaseEvent:row.eventId,releaseTick:t,samples:[]};lineageWindows.push(q);lineageLoose.set(lk,q);}
     }
     if(['fill_flask','drink'].includes(row.request?.type)){
      const e=structuredClone(n.memory.experience.find(x=>x.id===row.eventId)??null);
      if(e)waterEndpoints.push({t,actor:actorId,token:row.token,receipt:structuredClone(row),event:e,fillEventId:n.flask.fillEventId??null,creditedFillId:n.flask.creditedFillId??null});
     }
     if(active.has(k)){const at=active.get(k);active.delete(k);const contact={...at,endTick:t,end:view(n),completion:row,liveExperiment:structuredClone(n.discovery.experiments.find(x=>x.actionId===row.eventId)??null),liveEvent:structuredClone(n.memory.experience.find(x=>x.id===row.eventId)??null)};contacts.push(contact);if(contact.request.type==='grasp'){const proof=attestMotionCustody(actorId,contact,motionSamples.get(k)??[]);motionReceipts.push({t,actor:actorId,token:row.token,proof,samples:motionSamples.get(k)??[]});motionSamples.delete(k);}if(["grasp","pull","strike"].includes(contact.request.type))learners.get(actorId)?.radial?.contact(contact);const result=memories.get(actorId).receive(contact);if(result.ok)accepted.push({t,...result.record});learners.get(actorId).receive(contact);chain.get(actorId).contact(contact);learners.get(actorId)?.appraisal?.contact(contact);learners.get(actorId)?.consolidation?.receive(contact);
 const p=classifyTypedOutcome(actorId,contact),o=p.ok&&(p.effect==='material-detached'?p.evidence.successor:p.effect==='custody-acquired'?p.evidence.sourceAfter:null);
 if(p.ok&&p.effect==='material-detached'&&o&&contact.end.inventory.includes(o.id)&&cue(o)&&cue(p.evidence.sourceBefore)){
  const origin={actor:actorId,session:row.token.session,epoch:row.token.epoch,scene:contact.start.scene,source:contact.request.targetId,sourceCue:cue(p.evidence.sourceBefore),motor:contact.request.type,event:p.eventId,at:p.clock.endedAt,output:o.id,outputCue:cue(o)};
  lineageOrigins.push(origin);lineageOriginMap.set(key([actorId,row.token.epoch,o.id]),origin);
 }

 if(o&&cue(o)&&cue(p.evidence.sourceBefore)&&contact.end.inventory.includes(o.id)){
  const acq={...scope.get(actorId),scene:contact.start.scene,sourceTarget:contact.request.targetId,sourceCue:cue(p.evidence.sourceBefore),firstMotor:contact.request.type,firstEvent:p.eventId,outputTarget:o.id,outputCue:cue(o),acquiredAt:p.clock.endedAt,completedTick:t};acquisitions.push(acq);
  const plan=proposals.find(z=>z.t===contact.t&&z.actor===actorId&&z.proposal.kind==='acquisition');
  const intention=formBodyIntention(scope.get(actorId),plan,acq);
  if(intention){intentionEvents.push({t,actor:actorId,intention});if(mode==='unified-active')a(genome.get(actorId).setIntention(intention));}
 }}
     if(inFlight.has(k)){const m={...inFlight.get(k),endTick:t,end:view(n),completion:row};inFlight.delete(k);moves.push({...m,outcome:verifyMove(m,DISCOVERY_RULES.reach)});}
    }
   }
   const m=menus.findLast(z=>z.t===t&&z.view.actor===actorId),b=menuBodies.findLast(z=>z.t===t&&z.actor===actorId);
   if(m&&b){const r=admission.get(actorId).receive({...m,body:b.body,lifecycle:b.lifecycle},c.rows);if(r)admissionAccepted.push({t,...r});}
  }
  for(const n of s.agents){
   const records=chain.get(n.id)?.observe(n)??[];for(const record of records){chainReceipts.push({t,record});learners.get(n.id)?.appraisal?.body(record);learners.get(n.id)?.expression?.body(record);}
   for(const f of n.physiology.feedback??[]){
    if(f.provenance!=='collected')continue;
    const k=n.id+'|'+n.epoch+'|'+f.id;if(waterSeen.has(k))continue;
    waterSeen.add(k);waterFeedback.push({t,actor:n.id,epoch:n.epoch,feedback:structuredClone(f),body:bodySignals(n)});
   }
 }
  for(const n of s.agents)learners.get(n.id)?.social?.flush(t);
  a.equal(pending.size,0);a.equal(chosen.size,0);a.equal(proposal,null);a.equal(agencyPending,null);
  if(t%15===0)for(const [k,c] of active){
   if(c.request.type!=='grasp')continue;
   const n=s.agents.find(n=>n.id===c.actorId);if(!n||n.epoch!==c.begin.token.epoch)continue;
   const v=view(n),objects=v.objects.filter(o=>o.id===c.request.targetId),q={t,actor:n.id,epoch:n.epoch,scene:n.scene,token:c.begin.token,at:n.elapsed,position:v.position,source:objects.length===1?objects[0]:null,inventory:v.inventory,awake:n.lifecycle==='AWAKE'&&!isSleeping(n)};
   if(!motionSamples.has(k))motionSamples.set(k,[]);motionSamples.get(k).push(q);
  }
  if(t%15===0)for(const f of frames.slice(-s.agents.length)){
   const actor=f.actor,learner=learners.get(actor),result=learner?.step(f,[...active.values()].filter(c=>c.actorId===actor&&c.begin.token.epoch===f.epoch));
   const agency=learner?.agency?.frame(f);if(agency?.reason==='unexpected-displacement'){agencyOnsets.push({session:agency.session,...agency.event});learner?.appraisal?.agency({session:agency.session,...agency.event},f.at);}
   const radial=learner?.radial?.frame(f);if(radial){
    radialLearned.push(...radial.learned);radialFull.push(...radial.fullQueries);radialPrefix.push(...radial.prefixQueries);
    directedFull.push(...radial.directedFullQueries);directedPrefix.push(...radial.directedPrefixQueries);
    const previous=frames.findLast(z=>z.actor===f.actor&&z.t===f.t-15);
    if(previous)for(const x of radial.directedFullQueries){
     const ownTargets=decisions.filter(d=>d.actor===f.actor&&d.epoch===f.epoch&&d.t>=previous.t&&d.t<=f.t&&d.action.targetId).map(d=>d.action.targetId);
     ownTargets.push(...contacts.filter(c=>c.actorId===f.actor&&c.completion.token.epoch===f.epoch&&['pull','grasp','strike'].includes(c.request?.type)&&c.t<=f.t&&c.endTick>=previous.t).map(c=>c.request.targetId));
     ownTargets.push(...[...active.values()].filter(c=>c.actorId===f.actor&&c.begin.token.epoch===f.epoch&&['pull','grasp','strike'].includes(c.request?.type)&&c.t<=f.t).map(c=>c.request.targetId));
     const q=observedChange(previous,f,ownTargets);
     if(q.reason==='visible-change-near-peer'&&x.directed.calibrated.label)directedChanges.push({...q,motor:x.directed.calibrated.label,recognition:x.directed.calibrated});
    }
   }
   const social=learner?.social?.frame(f,radial?.prefixQueries??[]);if(social){socialPredictions.push(...social.predictions);socialRegistered.push(...social.registrations);socialObserved.push(...social.observed);}

   if(result?.observed)hypotheses.push(result.observed);
   if(result?.state?.reason==='visible-custody-transition')stateHypotheses.push(result.state);
  }
  for(const n of s.agents){const events=learners.get(n.id)?.appraisal?.flush()??[];appraisalEvents.push(...events);learners.get(n.id)?.expression?.stateEvents(events);}
  if(t%15===0){
   const fs0=frames.slice(-s.agents.length),poses=new Map(fs0.map(f=>[f.actor,learners.get(f.actor)?.appraisal?.pose(f.scene,f.at)??null]));
   for(const f of fs0){const other=fs0.find(o=>o.actor===f.peer?.id),visible=other?.awake?poses.get(other.actor):null;const ex=learners.get(f.actor)?.expression?.frame(f,poses.get(f.actor),visible);if(ex?.observation)expressionObservations.push(ex.observation);if(ex?.calibration)expressionCalibrations.push(ex.calibration);}
  }
  if(t%15===0)for(const q of lineageLoose.values()){
   const n=s.agents.find(n=>n.id===q.actor&&n.epoch===q.epoch);if(!n)continue;
   const v=view(n),objects=v.objects.filter(o=>o.id===q.target);
   q.samples.push({t,actor:n.id,epoch:n.epoch,scene:n.scene,at:n.elapsed,position:v.position,awake:n.lifecycle==='AWAKE'&&!isSleeping(n),object:objects.length===1?objects[0]:null,held:v.inventory.includes(q.target)});
  }
  if(t%3600===0)console.error(mode,Math.round(t/60),'sim seconds');
  if(t%600===0)for(const n of s.agents)bodySamples.push({t,actor:n.id,epoch:n.epoch,lifecycle:n.lifecycle,body:bodySignals(n),physiology:structuredClone(n.physiology),position:{...n.position}});
 }
 for(const m of inFlight.values())moves.push({...m,outcome:{reason:'horizon-censored'}});
 if(directedSelection)a(directedActivated,'missing frozen directed gate');
 w(panel+'-lineage-'+i+'.json',JSON.stringify({site,seconds,lineageReceipts,lineageOrigins,lineageWindows,directedFull,directedPrefix,directedChanges,directedOffers,directedActivated,motionReceipts,admissionAccepted,admissionStats:Object.fromEntries([...admission].map(([actor,m])=>[actor,m.stats()])),contacts,rows,final:s.agents.map(n=>({id:n.id,epoch:n.epoch,elapsed:n.elapsed,position:n.position,physiology:n.physiology,inventory:n.inventory,discovery:n.discovery,experience:n.memory.experience})),accepted,menus,decisions,moves,proofDiagnostics,frames,menuBodies,hypotheses,stateHypotheses,proposals,forecasts,bodySamples,chainReceipts,chainQueries,chainEnded,intentionEvents,agencyOnsets,agencyEnded,agencyOffers,radialLearned,radialFull,radialPrefix,socialPredictions,socialRegistered,socialObserved,appraisalEvents,expressionObservations,expressionCalibrations,expressionWitnesses,expressionStats:Object.fromEntries([...learners].map(([a,l])=>[a,{stats:l.expression?.stats(),state:l.expression?.inspect()}])),appraisalStats:Object.fromEntries([...learners].map(([a,l])=>[a,l.appraisal?.stats()])),archiveForecasts,archiveStats:Object.fromEntries([...learners].map(([a,l])=>[a,{stats:l.consolidation?.stats(),memory:l.consolidation?.inspect()}])),socialStats:Object.fromEntries([...learners].map(([a,l])=>[a,{stats:l.social?.stats(),memory:l.social?.inspect()}])),radialStats:Object.fromEntries([...learners].map(([a,l])=>[a,{stats:l.radial?.stats(),memory:l.radial?.inspect()}])),agencyStats:Object.fromEntries([...learners].map(([actor,l])=>[actor,{stats:l.agency?.stats(),records:l.agency?.inspect()}])),waterEndpoints,waterFeedback,chainStats:Object.fromEntries([...chain].map(([actor,l])=>[actor,{stats:l.stats(),records:l.inspect()}])),learnerStats:Object.fromEntries([...learners].map(([actor,l])=>[actor,l.stats()]))},null,2)+'\n');
}finally{try{stopExpressionWitness();rt.dispose();}finally{genome.dispose();}}
