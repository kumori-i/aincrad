import {choosePurposeInquiry,continuePurposeInquiry} from './bounded-purpose-inquiry.mjs';
import {createOwnPurposeProgress} from './own-purpose-progress.mjs';
import {bodyAllows} from './peer-cue.mjs';
import {appraiseBodyPaths} from './body-relevance.mjs';
import {chooseReconsideredRoute} from './choose-reconsidered-route.mjs';
import {createOwnRouteReconsideration} from './own-route-reconsideration.mjs';
import {nativeFormPreparedGoal,nativeQueryPreparedGoal} from './native-prepared-inquiry-port.mjs';
import {nativeCapacityOpportunity} from './native-capacity-preparation-port.mjs';
import {enableResearchDigestiveResidues,physicalDigestiveRows,procedureFeedbackWitness,researchDigestiveIntegrityError} from './source/src/biology.js';
import {subscribeResearchDigestiveTransfer} from './source/src/research-digestive-transfer.js';
import {createOwnLooseProcedureMemory} from './own-loose-procedure.mjs';
import {looseOrigin,ownCustody,sampleReceipt,attestProcedure} from './native-loose-port.mjs';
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
a.equal(mode,'admission-withheld');a.ok(Number.isSafeInteger(i)&&i>=0&&!!site);a.equal(seconds,1440);const routeArm=process.argv[10];a.equal(routeArm,'shadow');const inquiryArm=process.argv[11];a.ok(['active','withheld'].includes(inquiryArm));const activation=process.argv[6];a.equal(activation,'shadow');const capacityArm=process.argv[8];a.equal(capacityArm,'active');const preparedArm=process.argv[9];a.equal(preparedArm,'shadow');
const g=createOzarkWorldGeometry(),s=createOzarkState(g,{communicationSeed:site.communication});
a.ok([74203,74204].includes(site.ecologySeed));
const eco=createOzarkEcology(g,site.ecologySeed,0,{finiteAquatic:true}),digest=createHash('sha256').update(JSON.stringify(eco)).digest('hex');a.equal(digest,site.ecologyDigest);validateOzarkEcology(eco,g,{seed:site.ecologySeed,elapsed:0,finiteAquatic:true});a.equal(createHash('sha256').update(JSON.stringify(eco)).digest('hex'),digest);s.environment.ecology=eco;
s.agents=s.agents.map(({id})=>Object.assign(createNpc({id,mode:'discovery',seed:site.seed}),{position:{...site[id]}}));s.npc=s.agents[0];s.agents.forEach(n=>bindOzarkWorldAgent(n,g,s));
const residueArm=process.argv[7];a.equal(residueArm,'on');
if(residueArm==='on')for(const n of s.agents)enableResearchDigestiveResidues(n);
const metabolicReceipts=[],digestiveTransfers=[],authenticBodyFeedback=[],witnessSeen=new Set();
function digestiveSnapshot(n){
 const f=n.physiology,rs=physicalDigestiveRows(f);
 return {at:n.elapsed,epoch:n.epoch,marker:f.researchDigestiveResidueVersion??null,pending:f.stomach.length,residues:f.researchDigestiveResidues?.length??0,mass:rs.reduce((s,x)=>s+x.remainingMassGrams,0),massIds:rs.map(x=>x.id),physical:rs.map(x=>({id:x.id,remainingMassGrams:x.remainingMassGrams,remainingKcal:x.remainingKcal,remainingWaterMl:x.remainingWaterMl,originalMassGrams:x.originalMassGrams,originalKcal:x.originalKcal,originalWaterMl:x.originalWaterMl,actionId:x.actionId,objectId:x.objectId,at:x.at})),totals:structuredClone(f.totals),body:bodySignals(n)};
}
let metabolicBefore=new Map();

const looseOrigins=[],looseCustodies=[],looseSamples=[],looseScopes=new Map(),looseRecords=[],looseQueries=[];
const boundedOwn=(xs,r)=>{xs.push(r);const same=xs.filter(x=>x.actor===r.actor&&x.session===r.session&&x.epoch===r.epoch);if(same.length>128)xs.splice(xs.indexOf(same[0]),1);};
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
let capacityPending=null,capacityUsed=false;const capacityOffers=[];
let preparedGoal=null,preparedRetired=false,preparedPending=null;const preparedEvents=[],preparedOffers=[];
const routeModels=new Map(),routeWitnesses=[],routeReconsidered=[],routePlans=[],routePaidPaths=[],routeOffers=[],routePlanned=new Map(),pathPending=new Map();let routeProposal=null,routeUsed=false;
const purposeModels=new Map(),purposeSignals=[],purposeOptions=[],purposeId=x=>JSON.stringify([x.kind,x.sourceId,x.techniqueId]);
const inquiryGoals=new Map(),inquiryUsed=new Set(),inquiryQueries=[],inquiryOptions=[],inquiryOffers=[],inquiryDecisions=[],inquiryPaid=[],inquiryAdmitted=[],inquiryCounts={};let inquiryPending=null;

function purposeModel(s){const k=routeKey(s);if(!purposeModels.has(k))purposeModels.set(k,createOwnPurposeProgress(s,{meaningfulProgress:NPC_RULES.tileSize/4,minimumRemaining:DISCOVERY_RULES.reach},(_,x)=>x));return purposeModels.get(k);}
const routeKey=s=>JSON.stringify([s.actor,s.session,s.epoch,s.scene]);
function routeModel(s){const k=routeKey(s);if(!routeModels.has(k))routeModels.set(k,createOwnRouteReconsideration(s,{minimumClosing:NPC_RULES.tileSize/4,localRadius:NPC_RULES.tileSize/2},(_,x)=>x));return routeModels.get(k);}
const hooks={
 routeWitness(n,data){
  const sc=scope.get(n.id);if(!sc||sc.epoch!==n.epoch||!data.purpose)return false;const s={...sc,scene:n.scene};
  if(data.phase==='planned'){
   const entries=routePlanned.get(n.id)??[];entries.push({t:tick,at:n.elapsed,scope:s,...data});routePlanned.set(n.id,entries);return false;
  }
  if(data.phase==='inquiry-query'){
   const q={...s,purpose:purposeId(data.purpose),goal:data.point,position:{...n.position},at:n.elapsed},k=routeKey(s),g=inquiryGoals.get(k),body=bodySignals(n),bodyEligible=bodyAllows(body,n.lifecycle);
   if(!bodyEligible||data.purpose.kind!=='learned-procedure'||inquiryUsed.has(k)&&(!g?.arrival||g.contactUsed)||g&&g.purpose!==q.purpose)return false;
   const signal=purposeModel(s).query(q);
   if(!g&&signal.reason!=='reconsider-purpose')return false;
   inquiryQueries.push({t:tick,actor:n.id,k,query:q,signal,body,lifecycle:n.lifecycle,base:data.selected,baseLength:data.baseLength,purpose:data.purpose,run:structuredClone(n.discovery.run??null),goal:g?structuredClone(g):null});return true;
  }
  if(data.phase==='inquiry-options'){
   const p=inquiryQueries.findLast(x=>x.t===tick&&x.actor===n.id&&same(x.base,data.selected)&&same(x.purpose,data.purpose));if(!p)return false;
   const v={...view(n),session:s.session},mem=chain.get(n.id),own=mem?.inspect()??[],request={query:p.query,signal:p.signal,purpose:p.purpose,body:p.body,lifecycle:p.lifecycle,view:v,local:data.local,remote:data.remote,own,expect:q=>mem?.expect(q),baseLength:p.baseLength,reach:DISCOVERY_RULES.reach,vision:NPC_RULES.visionRadius,goal:p.goal};
   const choice=p.goal?continuePurposeInquiry(request):choosePurposeInquiry(request);
   inquiryCounts[choice.reason]=(inquiryCounts[choice.reason]??0)+1;
   inquiryOptions.push({...p,view:v,local:data.local,remote:data.remote,own,choice});return choice.reason==='eligible'?choice:null;
  }
  if(data.phase==='inquiry-native'){
   const q=inquiryOptions.findLast(x=>x.t===tick&&x.actor===n.id&&same(x.choice,data.offer));a.ok(q);a.equal(inquiryPending,null);
   inquiryPending={...q,action:data.action,path:data.path??null,menu:data.menu??null,arm:inquiryArm};inquiryOffers.push(inquiryPending);return inquiryArm==='active';
  }
  if(data.phase==='purpose-query'){
   const q={...s,purpose:purposeId(data.purpose),goal:data.point,position:{...n.position},at:n.elapsed},signal=purposeModel(s).query(q);
   if(signal.reason!=='reconsider-purpose')return false;
   const body=bodySignals(n),bodyEligible=bodyAllows(body,n.lifecycle);
   purposeSignals.push({t:tick,actor:n.id,query:q,signal,selected:data.selected,purpose:data.purpose,body,bodyEligible});return true;
  }
  if(data.phase==='purpose-options'){
   const signal=purposeSignals.findLast(x=>x.t===tick&&x.actor===n.id&&same(x.selected,data.selected)&&same(x.purpose,data.purpose));
   if(!signal)return false;
   const v=view(n),mem=chain.get(n.id),options=[];
   for(const c of data.local){
    const o=v.objects.find(x=>x.id===c.action.targetId&&x.scene===v.scene);
    if(!o||!cue(o)||!o.position||dist(o.position,v.position)>DISCOVERY_RULES.reach||o.motion!=='still'||!(o.count>0)||v.inventory.includes(o.id)||o.id===data.purpose.sourceId||!['inspect_object','pull','grasp','strike'].includes(c.action.type))continue;
    const expected=mem?.expect({...s,at:v.elapsed,sourceTarget:o.id,sourceCue:cue(o),firstMotor:c.action.type}),assessment=appraiseBodyPaths(expected,signal.body);
    const prior=mem?.inspect()??[],selfAdverse=prior.some(x=>x.sourceTarget===o.id&&x.scene===v.scene&&x.recognizedAt<v.elapsed&&(x.effect==='discomfort'||x.pain!=='none'));
    options.push({action:c.action,object:o,trial:c.trial,assessment,selfAdverse,untried:c.trial.attempts===0});
   }
   purposeOptions.push({t:tick,actor:n.id,query:signal,view:v,options,actualOwnBodyMemory:mem?.inspect()??[]});
   return false;
  }
  if(data.phase==='query'){
   const q={...s,need:'food',motor:'move',at:n.elapsed,target:data.selected.target,position:{...n.position}},z=routeModel(s).query(q);
   if(z.reason!=='reconsider-route-purpose')return false;
   routeReconsidered.push({t:tick,actor:n.id,query:q,signal:z,selected:data.selected,point:data.point,purpose:data.purpose,body:bodySignals(n)});return true;
  }
  if(data.phase==='options'){
   const witness=routeReconsidered.findLast(x=>x.actor===n.id&&x.t===tick&&same(x.selected,data.selected)&&same(x.point,data.point)&&same(x.purpose,data.purpose));
   if(!witness)return false;
   const offer=routeUsed?{reason:'first-only-completed',index:null}:chooseReconsideredRoute({query:witness.query,signal:witness.signal,purpose:data.purpose,point:data.point,options:data.alternatives,receipts:routePaidPaths,body:bodySignals(n),lifecycle:n.lifecycle,maxLength:data.speed*(NPC_RULES.maxActionSeconds-1)});
   routeWitnesses.push({t:tick,actor:n.id,at:n.elapsed,observation:data,offer});
   if(offer.reason!=='eligible')return false;
   a.equal(routeProposal,null);routeProposal={t:tick,actor:n.id,witness,offer,base:data.alternatives[0],alternative:data.alternatives[offer.index],arm:routeArm};
   const chosen=routeArm==='active'?routeProposal.alternative:routeProposal.base;
   if(routeArm==='active'){
    const entries=routePlanned.get(n.id)??[];
    entries.push({t:tick,at:n.elapsed,scope:s,selected:chosen.action,point:data.point,purpose:data.purpose,path:chosen.path});
    routePlanned.set(n.id,entries);return offer.index;
   }
  }
  return false;
 },
 performed(n,action,result,active){
  const x=inquiryDecisions.findLast(x=>x.t===tick&&x.actor===n.id&&x.matched&&same(x.action,action));
  if(x&&result?.ok===true&&active&&same(active.request,action)){
   const path=Array.isArray(active.route)?active.route.map(({x,y})=>({x,y})):null;
   inquiryAdmitted.push({t:tick,actor:n.id,kind:x.choice.kind,action:structuredClone(action),path,matchedPath:x.choice.kind==='approach'?same(path,x.path):null});
  }
  const p=pathPending.get(n.id);pathPending.delete(n.id);
  if(!p||p.t!==tick||!same(p.selected,action)||result?.ok!==true||!active||!same(active.request,action)||!Array.isArray(active.route))return;
  const path=active.route.map(({x,y})=>({x,y}));
  routePlans.push({...p,path,plannedPath:p.path,matched:same(path,p.path)});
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
  if(p.reason!=='eligible'){
   if(capacityUsed)return undefined;
   const cap=nativeCapacityOpportunity({...sc,scene:v.scene},entry,entry.body,n.lifecycle,owned,menus,decisions,rows);
   if(cap.reason!=='eligible')return undefined;
   a.equal(capacityPending,null);capacityUsed=true;capacityPending={t:tick,actor:n.id,scope:{...sc,scene:v.scene},body:entry.body,prior:owned,offer:cap,arm:capacityArm};
   return capacityArm==='active'?cap.index:undefined;
  }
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
 choosePreparedGoal(n,choices,sequence,freeHand){
  if(preparedRetired||proposal||agencyPending||capacityPending)return undefined;
  const offered=capacityOffers.find(x=>x.actor===n.id);if(!offered)return undefined;
  const sc=scope.get(n.id),v=view(n);if(!sc||sc.epoch!==n.epoch)return undefined;
  const sx={...sc,scene:v.scene},b=bodySignals(n),entry={t:tick,at:n.elapsed,view:v,trace:{choices,selected:0,sequence,freeHand}};
  if(!preparedGoal){
   const f=nativeFormPreparedGoal(sx,offered,entry,b,n.lifecycle,menus,decisions,rows);
   preparedEvents.push({t:tick,actor:n.id,phase:'formation',...f});
   if(f.reason!=='formed'){preparedRetired=true;return undefined;}preparedGoal=f.goal;
  }
  const learner=learners.get(n.id);if(!learner){preparedRetired=true;return undefined;}
  const q=nativeQueryPreparedGoal(sx,preparedGoal,entry,b,n.lifecycle,learner,decisions,contacts);
  preparedEvents.push({t:tick,actor:n.id,phase:'query',goal:preparedGoal,query:q,body:b});
  if(q.reason==='native-already-supported')return undefined;
  if(q.reason!=='eligible'){preparedRetired=true;return undefined;}
  a.equal(preparedPending,null);preparedPending={t:tick,actor:n.id,scope:sx,goal:preparedGoal,query:q,arm:preparedArm};
  return preparedArm==='active'?q.index:undefined;
 },
 observeLate(n,trace){
  menuBodies.push({t:tick,actor:n.id,body:bodySignals(n),lifecycle:n.lifecycle});
  a.ok(!pending.has(n.id));a.ok(trace.selected>=0&&trace.selected<trace.choices.length);
  const v=view(n),sc=scope.get(n.id),records=sc?.epoch===n.epoch?memories.get(n.id).inspect():[];
  const tried=[...new Set(Object.keys(n.discovery.trials||{}).map(k=>k.split('|')[0]))];
  const entry={t:tick,at:n.elapsed,view:v,records,tried,trace};
  if(sc){
   const k=JSON.stringify([n.id,sc.session,n.epoch,v.scene]),slot=looseScopes.get(k);
   if(slot){const options=[];
    for(let index=0;index<trace.choices.length;index++){const c=trace.choices[index],object=v.objects.find(x=>x.id===c.action?.targetId&&x.scene===v.scene);if(!object||!cue(object)||v.inventory.includes(object.id))continue;
     const prior=slot.model.available({actor:n.id,session:sc.session,epoch:n.epoch,scene:v.scene,at:n.elapsed,sourceCue:cue(object),sourceTarget:object.id,motor:c.action.type}).filter(r=>r.feedback.effect==='sustained'&&r.feedback.hunger==='easing'&&r.feedback.energy==='easing');
     if(prior.length)options.push({index,choice:structuredClone(c),prior:prior.map(r=>({source:r.origin.source,output:r.origin.output,at:r.feedback.recognizedAt,steps:r.steps}))});
    }
    if(options.length)looseQueries.push({actor:n.id,session:sc.session,epoch:n.epoch,scene:v.scene,t:tick,at:n.elapsed,selected:trace.selected,options});
   }
  }
  const alternatives=trace.choices.flatMap((c,index)=>c.origin?[{index,source:c.origin.objectId,gap:trace.choices[trace.selected].score-c.score,...routeOpportunity(entry,c,DISCOVERY_RULES.reach)}]:[]);
  pending.set(n.id,{entry,alternatives});
 },
 decision(n,d){
  const event={t:tick,actor:n.id,epoch:n.epoch,at:n.elapsed,action:structuredClone(d.action),need:d.need};decisions.push(event);
  if(inquiryPending){
   const p=inquiryPending;a.equal(p.t,tick);a.equal(p.actor,n.id);
   const matched=d.need==='understanding'&&same(d.action,p.action);
   inquiryDecisions.push({...p,actual:structuredClone(d.action),need:d.need,matched,retainedRun:structuredClone(n.discovery.run??null)});
   if(p.choice.kind==='approach'){
    inquiryUsed.add(p.k);
    if(inquiryArm==='active'&&matched){const sx={actor:p.query.actor,session:p.query.session,epoch:p.query.epoch,scene:p.query.scene};inquiryGoals.set(p.k,{...sx,purpose:p.query.purpose,sourceId:p.purpose.sourceId,source:p.choice.source,mode:p.choice.mode,formedAt:p.query.at,arrival:null,contactUsed:false});}
   }else if(inquiryArm==='active'&&matched){const g=inquiryGoals.get(p.k);a.ok(g?.arrival);g.contactUsed=true;}
   inquiryPending=null;
  }
  const plans=routePlanned.get(n.id)??[];routePlanned.delete(n.id);
  if(d.need==='food'&&d.action?.type==='move'){
   const plan=plans.findLast(x=>x.t===tick&&same(x.selected,d.action));if(plan)pathPending.set(n.id,plan);
  }
  if(routeProposal){a.equal(routeProposal.t,tick);a.equal(routeProposal.actor,n.id);
   const selected=routeArm==='active'?routeProposal.alternative.action:routeProposal.base.action;
   const matched=d.need==='food'&&same(d.action,selected);
   routeOffers.push({...routeProposal,actual:structuredClone(d.action),need:d.need,matched});if(matched)routeUsed=true;routeProposal=null;
  }
  if(agencyPending){a.equal(agencyPending.t,tick);a.equal(agencyPending.actor,n.id);const expected=activation==='active'?agencyPending.offer.choice.action:agencyPending.base.action;
   a.deepEqual(d.action,expected);a.equal(d.need,'understanding');agencyOffers.push({...agencyPending,actual:structuredClone(d.action)});agencyPending=null;}
learners.get(n.id)?.noteDecision(event);learners.get(n.id)?.agency?.decision(event);learners.get(n.id)?.social?.noteDecision(event);
  const p=pending.get(n.id);if(!p)return;pending.delete(n.id);
  const {entry,alternatives}=p;const pick=entry.trace.choices[entry.trace.selected];
  if(capacityPending){a.equal(capacityPending.t,tick);a.equal(capacityPending.actor,n.id);a.deepEqual(d.action,capacityArm==='active'?capacityPending.offer.choice.action:capacityPending.offer.base.action);a.equal(d.need,'understanding');a.equal(entry.trace.selected,capacityArm==='active'?capacityPending.offer.index:0);capacityOffers.push({...capacityPending,actual:structuredClone(d.action)});capacityPending=null;}
  a.equal(entry.at,n.elapsed);
  if(preparedPending){a.equal(preparedPending.t,tick);a.equal(preparedPending.actor,n.id);a.deepEqual(d.action,preparedArm==='active'?preparedPending.query.choice.action:preparedPending.query.base.action);a.equal(d.need,'understanding');a.equal(entry.trace.selected,preparedArm==='active'?preparedPending.query.index:0);preparedOffers.push({...preparedPending,actual:structuredClone(d.action)});preparedPending=null;}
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
const stopTransferAudit=subscribeResearchDigestiveTransfer(s.environment.ecology,event=>digestiveTransfers.push({t:tick,event}));
try{
 for(let t=1;t<=Math.round(seconds/CONFIG.fixedStep);t++){
  tick=t;metabolicBefore=new Map();
  for(const n of s.agents)if(['sample','drink'].includes(n.active?.request?.type))metabolicBefore.set(n.id,digestiveSnapshot(n));
  s.elapsed+=CONFIG.fixedStep;rt.tick(CONFIG.fixedStep);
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
     if(row.admitted&&verb.has(row.normalizedRequest?.type)){const c={t,actorId,request:row.normalizedRequest,begin:request,dispatch:row,start:view(n)};active.set(k,c);const f=learners.get(actorId).forecast(c);if(f){forecasts.push({t,actorId,token:row.token,...f});learners.get(actorId)?.appraisal?.forecast(f,row.token);}const cf=learners.get(actorId)?.consolidation?.forecast(c);if(cf)archiveForecasts.push({t,actorId,token:row.token,...cf});const z=chain.get(actorId).expect(c.start,c.request);if(z){const supported=z.paths.some(p=>Object.values(p.effects).some(e=>e.reason==='conditional-relief'));chainQueries.push({t,actorId,token:row.token,at:c.start.elapsed,scene:c.start.scene,source:c.request.targetId,motor:c.request.type,body:bodySignals(n),supported,expectation:z,...(supported?{prior:chain.get(actorId).inspect()}:{} )});}}
     const p=chosen.get(actorId);if(p){chosen.delete(actorId);a.equal(p.entry.t,t);a.ok(same(p.choice.action,row.normalizedRequest));const record={...p,begin:request,dispatch:row};if(row.admitted&&!row.threw)inFlight.set(k,record);else moves.push({...record,outcome:{reason:'not-admitted'}});}
    }
    if(row.kind==='censored'){motionSamples.delete(k);learners.get(actorId)?.appraisal?.censored(row.token);active.delete(k);if(inFlight.has(k)){moves.push({...inFlight.get(k),outcome:{reason:'censored'}});inFlight.delete(k);}}
    if(row.kind==='completion'){
     if(inquiryArm==='active'&&inquiryGoals.size&&row.request&&row.token){
      const receiptRows=rows.filter(x=>x.actorId===actorId&&key(x.row.token)===k);
      const req=receiptRows.find(x=>x.row.kind==='request'),p=req?inquiryDecisions.find(x=>x.actor===actorId&&x.matched&&x.t===req.t&&same(x.action,row.request)):null;
      if(p){
       const dis=receiptRows.find(x=>x.row.kind==='dispatch-return')?.row,g=inquiryGoals.get(p.k),actual=inquiryAdmitted.find(x=>x.t===p.t&&x.actor===p.actor);
       const exact=!!(dis?.admitted&&!dis.threw&&actual&&row.link==='exact-active-or-synchronous-request'&&same(dis.normalizedRequest,row.request)&&req.row.start.at===p.query.at&&same(req.row.start.position,p.query.position)&&req.row.token.session===p.query.session&&row.end.scene===p.query.scene&&row.end.epoch===p.query.epoch&&row.result.durationSeconds>0);
       inquiryPaid.push({t:tick,actor:actorId,decisionTick:p.t,token:row.token,kind:p.choice.kind,exact,receipt:structuredClone(row),admission:actual??null,body:bodySignals(n)});
       if(g&&exact&&p.choice.kind==='approach'&&actual.matchedPath&&row.result.ok===true&&row.result.code==='ARRIVED'&&row.arrival?.reported===true&&dist(row.end.position,g.source.position)<=DISCOVERY_RULES.reach){
        g.arrival={actor:g.actor,session:g.session,epoch:g.epoch,scene:g.scene,endedAt:row.end.at,event:row.eventId,paid:row.result.durationSeconds,position:{...row.end.position},success:true};
       }
      }
     }
     if(row.request?.type==='move'&&row.result?.durationSeconds>0&&(row.result.ok===true||['ACTION_TIMEOUT','ROUTE_BLOCKED'].includes(row.result.code))){
      const rs=rows.filter(x=>x.actorId===actorId&&key(x.row.token)===k),req=rs.find(x=>x.row.kind==='request'),dis=rs.find(x=>x.row.kind==='dispatch-return'),d0=req?decisions.find(x=>x.actor===actorId&&x.t===req.t&&same(x.action,row.request)):null;
      if(req&&dis?.row.admitted&&!dis.row.threw&&d0&&same(dis.row.normalizedRequest,row.request)&&req.row.start.scene===row.end.scene&&req.row.start.at===d0.at){
       const sx={actor:actorId,session:row.token.session,epoch:row.token.epoch,scene:row.end.scene},r0={...sx,need:d0.need,motor:'move',event:row.eventId,startedAt:req.row.start.at,endedAt:row.end.at,paid:row.result.durationSeconds,target:row.request.target,before:req.row.start.position,after:row.end.position,success:row.result.ok===true,timedOut:row.result.code==='ACTION_TIMEOUT'};a.ok(routeModel(sx).receive(r0));
       const plan=routePlans.findLast(p=>p.t===req.t&&p.scope.actor===actorId&&same(p.selected,row.request)&&p.scope.session===row.token.session&&p.scope.epoch===row.token.epoch&&p.scope.scene===row.end.scene);
       if(plan&&plan.matched&&dis.row.route&&row.route&&plan.path.length===dis.row.route.length&&plan.path.length===row.route.length&&same(plan.path.at(-1),row.request.target)&&same(dis.row.route.endpoint,row.route.endpoint)&&row.link==='exact-active-or-synchronous-request')
        {routePaidPaths.push({...r0,purpose:plan.purpose,point:plan.point,path:plan.path,index:row.route.index,code:row.result.code,t:req.t,token:row.token});
         const evidence={...sx,purpose:purposeId(plan.purpose),event:r0.event,startedAt:r0.startedAt,endedAt:r0.endedAt,paid:r0.paid,goal:plan.point,waypoint:r0.target,before:r0.before,after:r0.after,arrived:r0.success};
         a.ok(purposeModel(sx).receive(evidence));
        }

      }
     }

     if(['sample','drink'].includes(row.request?.type)){
      const before=metabolicBefore.get(actorId)??null,after=digestiveSnapshot(n);
      const error=researchDigestiveIntegrityError(n.physiology);a.equal(error,null);
      metabolicReceipts.push({t,actor:actorId,request:row.request,event:row.eventId,receipt:structuredClone(row),before,after});
     }
     if(row.request?.type==='sample'){const p=sampleReceipt(rows.filter(x=>key(x.row.token)===key(row.token)));if(p)boundedOwn(looseSamples,p);}
     
     if(['fill_flask','drink'].includes(row.request?.type)){
      const e=structuredClone(n.memory.experience.find(x=>x.id===row.eventId)??null);
      if(e)waterEndpoints.push({t,actor:actorId,token:row.token,receipt:structuredClone(row),event:e,fillEventId:n.flask.fillEventId??null,creditedFillId:n.flask.creditedFillId??null});
     }
     if(active.has(k)){const at=active.get(k);active.delete(k);const contact={...at,endTick:t,end:view(n),completion:row,liveExperiment:structuredClone(n.discovery.experiments.find(x=>x.actionId===row.eventId)??null),liveEvent:structuredClone(n.memory.experience.find(x=>x.id===row.eventId)??null)};contacts.push(contact);
       const loose=looseOrigin(contact),custody=ownCustody(contact);if(loose)boundedOwn(looseOrigins,loose);if(custody)boundedOwn(looseCustodies,custody);
       if(contact.request.type==='grasp'){const proof=attestMotionCustody(actorId,contact,motionSamples.get(k)??[]);motionReceipts.push({t,actor:actorId,token:row.token,proof,samples:motionSamples.get(k)??[]});motionSamples.delete(k);}if(["grasp","pull","strike"].includes(contact.request.type))learners.get(actorId)?.radial?.contact(contact);const result=memories.get(actorId).receive(contact);if(result.ok)accepted.push({t,...result.record});learners.get(actorId).receive(contact);chain.get(actorId).contact(contact);learners.get(actorId)?.appraisal?.contact(contact);learners.get(actorId)?.consolidation?.receive(contact);
 const p=classifyTypedOutcome(actorId,contact),o=p.ok&&(p.effect==='material-detached'?p.evidence.successor:p.effect==='custody-acquired'?p.evidence.sourceAfter:null);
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
   const records=chain.get(n.id)?.observe(n)??[];for(const record of records){chainReceipts.push({t,record});
    const evidence=attestProcedure(record,looseOrigins,looseCustodies,looseSamples,rows.filter(x=>x.actorId===n.id).slice(-1024));
    if(evidence){const scope0={actor:record.actor,session:record.session,epoch:record.epoch,scene:record.scene},k=JSON.stringify([scope0.actor,scope0.session,scope0.epoch,scope0.scene]);
     let slot=looseScopes.get(k);if(!slot){let permit=null;const model=createOwnLooseProcedureMemory(scope0,(actor,x)=>actor===scope0.actor&&x===permit?x:null);slot={model,receive(x){permit=x;try{return model.receive(x)}finally{permit=null}}};looseScopes.set(k,slot);}
     const path=slot.receive(evidence);if(path)looseRecords.push({t,record:path});
    }
    learners.get(n.id)?.appraisal?.body(record);learners.get(n.id)?.expression?.body(record);}
   for(const f of n.physiology.feedback??[]){
    if(f.provenance!=='collected')continue;
    const k=n.id+'|'+n.epoch+'|'+f.id;if(waterSeen.has(k))continue;
    waterSeen.add(k);waterFeedback.push({t,actor:n.id,epoch:n.epoch,feedback:structuredClone(f),body:bodySignals(n)});
   }
 }
  for(const n of s.agents){
   for(const fx of n.physiology.feedback){const id=n.id+'|'+n.epoch+'|'+fx.id;if(witnessSeen.has(id))continue;witnessSeen.add(id);const witness=procedureFeedbackWitness(n,fx);
    if(witness)authenticBodyFeedback.push({t,actor:n.id,epoch:n.epoch,feedback:structuredClone(fx),authentic:true});}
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
   const radial=learner?.radial?.frame(f);if(radial){radialLearned.push(...radial.learned);radialFull.push(...radial.fullQueries);radialPrefix.push(...radial.prefixQueries);}
   const social=learner?.social?.frame(f,radial?.prefixQueries??[]);if(social){socialPredictions.push(...social.predictions);socialRegistered.push(...social.registrations);socialObserved.push(...social.observed);}

   if(result?.observed)hypotheses.push(result.observed);
   if(result?.state?.reason==='visible-custody-transition')stateHypotheses.push(result.state);
  }
  for(const n of s.agents){const events=learners.get(n.id)?.appraisal?.flush()??[];appraisalEvents.push(...events);learners.get(n.id)?.expression?.stateEvents(events);}
  if(t%15===0){
   const fs0=frames.slice(-s.agents.length),poses=new Map(fs0.map(f=>[f.actor,learners.get(f.actor)?.appraisal?.pose(f.scene,f.at)??null]));
   for(const f of fs0){const other=fs0.find(o=>o.actor===f.peer?.id),visible=other?.awake?poses.get(other.actor):null;const ex=learners.get(f.actor)?.expression?.frame(f,poses.get(f.actor),visible);if(ex?.observation)expressionObservations.push(ex.observation);if(ex?.calibration)expressionCalibrations.push(ex.calibration);}
  }
  if(t%3600===0)console.error(mode,Math.round(t/60),'sim seconds');
  if(t%600===0)for(const n of s.agents)bodySamples.push({t,actor:n.id,epoch:n.epoch,lifecycle:n.lifecycle,body:bodySignals(n),physiology:structuredClone(n.physiology),position:{...n.position}});
  if(s.agents.some(n=>n.lifecycle==='COLLAPSED')){console.error('native collapse, stopping fresh-life horizon at',t);break;}
 }
 for(const m of inFlight.values())moves.push({...m,outcome:{reason:'horizon-censored'}});
 const finalEco=s.environment.ecology,hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),finalEcologyDigest=hash(finalEco);
 validateOzarkEcology(finalEco,g,{seed:site.ecologySeed,elapsed:s.environment.elapsed,finiteAquatic:true});a.equal(hash(finalEco),finalEcologyDigest);
 const ecologyValidation={accepted:true,digest:finalEcologyDigest,elapsed:s.environment.elapsed,plants:finalEco.plants.length,animals:finalEco.animals.length,materials:finalEco.materials.length};
 w(panel+'-purpose-inquiry-'+inquiryArm+'-'+i+'.json',JSON.stringify({site,plannedSeconds:seconds,seconds:s.elapsed,residueArm,capacityArm,capacityOffers,preparedArm,preparedOffers,preparedEvents,routeReconsidered,routeWitnesses,routeArm,routePlans,routePaidPaths,routeOffers,purposeSignals,purposeOptions,inquiryArm,inquiryQueries,inquiryOptions,inquiryOffers,inquiryDecisions,inquiryPaid,inquiryAdmitted,inquiryCounts,inquiryGoals:Object.fromEntries(inquiryGoals),metabolicReceipts,digestiveTransfers,authenticBodyFeedback,ecologyValidation,looseRecords,looseQueries,motionReceipts,admissionAccepted,admissionStats:Object.fromEntries([...admission].map(([actor,m])=>[actor,m.stats()])),contacts,rows,final:s.agents.map(n=>({id:n.id,epoch:n.epoch,elapsed:n.elapsed,position:n.position,physiology:n.physiology,inventory:n.inventory,discovery:n.discovery,experience:n.memory.experience})),accepted,menus,decisions,moves,proofDiagnostics,frames,menuBodies,hypotheses,stateHypotheses,proposals,forecasts,bodySamples,chainReceipts,chainQueries,chainEnded,intentionEvents,agencyOnsets,agencyEnded,agencyOffers,radialLearned,radialFull,radialPrefix,socialPredictions,socialRegistered,socialObserved,appraisalEvents,expressionObservations,expressionCalibrations,expressionWitnesses,expressionStats:Object.fromEntries([...learners].map(([a,l])=>[a,{stats:l.expression?.stats(),state:l.expression?.inspect()}])),appraisalStats:Object.fromEntries([...learners].map(([a,l])=>[a,l.appraisal?.stats()])),archiveForecasts,archiveStats:Object.fromEntries([...learners].map(([a,l])=>[a,{stats:l.consolidation?.stats(),memory:l.consolidation?.inspect()}])),socialStats:Object.fromEntries([...learners].map(([a,l])=>[a,{stats:l.social?.stats(),memory:l.social?.inspect()}])),radialStats:Object.fromEntries([...learners].map(([a,l])=>[a,{stats:l.radial?.stats(),memory:l.radial?.inspect()}])),agencyStats:Object.fromEntries([...learners].map(([actor,l])=>[actor,{stats:l.agency?.stats(),records:l.agency?.inspect()}])),waterEndpoints,waterFeedback,chainStats:Object.fromEntries([...chain].map(([actor,l])=>[actor,{stats:l.stats(),records:l.inspect()}])),learnerStats:Object.fromEntries([...learners].map(([actor,l])=>[actor,l.stats()]))},null,2)+'\n');
}finally{try{stopTransferAudit();stopExpressionWitness();rt.dispose();}finally{genome.dispose();}}
