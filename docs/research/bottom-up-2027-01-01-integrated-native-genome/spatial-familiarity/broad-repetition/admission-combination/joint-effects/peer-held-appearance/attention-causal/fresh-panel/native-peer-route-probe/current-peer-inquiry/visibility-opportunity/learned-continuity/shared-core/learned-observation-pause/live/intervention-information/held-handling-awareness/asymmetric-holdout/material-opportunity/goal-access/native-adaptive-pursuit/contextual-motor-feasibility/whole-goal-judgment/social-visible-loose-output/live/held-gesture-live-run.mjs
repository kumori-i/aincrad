import {createPrivateObservedSourceOutput} from './private-observed-source-output.mjs';
import {observedOutputInquiry} from './observed-output-inquiry.mjs';
import {visibleLooseOutput} from './visible-loose-output-port.mjs';
import {createNativeSourceOutputPort} from './native-source-output-port.mjs';
import {bodyAllows} from './peer-cue.mjs';
import {createPrivateSourceOutputMemory} from './private-source-output-memory.mjs';
import {sourceDetailInquiry} from './source-detail-inquiry.mjs';
import {writeLargeJson} from './write-large-json.mjs';
import {registerResearchObservedRoute} from './source/src/research-observed-route.js';
import {sameEndpointRouteChoice} from './same-endpoint-route-choice.mjs';
import {createNativePlanExpectationPort} from './native-plan-expectation-port.mjs';
import {conditionalGoalContinuation} from './conditional-goal-continuation.mjs';
import {readResearchMotorAdmission} from './source/src/research-motor-feasibility.js';
import {takeResearchMotor} from './source/src/research-motor-feasibility.js';
import {registerResearchGoalAccess,takeResearchGoalAccessPayment} from './source/src/research-goal-access.js';
import {createNativeGoalAccessPort} from './native-goal-access-port.mjs';
import {createGoalAccessMemory} from './goal-access-memory.mjs';
import {enableResearchFruitPhenotypes,researchFruitReport} from './source/src/research-fruit-phenotypes.js';
import {createNativeHeldGesturePort} from './native-held-gesture-port.mjs';
import {sceneHeldHandling,projectHeldHandling} from './held-handling-presentation.mjs';
import {createNativeInterventionInformationPort} from './native-intervention-information-port.mjs';
import {createNativeObservedChangeWindowPort} from './native-observed-change-window-port.mjs';
import {createNativeVisibilityContinuityPort} from './native-visibility-continuity-port.mjs';
import {observePeerNewHeldAppearance} from './peer-new-held-appearance.mjs';
import {peerHeldAppearanceInquiry} from './peer-held-appearance-inquiry.mjs';
import {jointAdmissionEffect} from './joint-admission-effect.mjs';
import {createOwnLocationInquiryHistory} from './own-location-inquiry-history.mjs';
import {assessSpatialNovelty} from './spatial-novelty-arbitration.mjs';
import {createVisibleLocationFamiliarity} from './visible-location-familiarity.mjs';
import {needMatchedHeldSample} from './need-matched-held-sample.mjs';
import {ownSampleHistory} from './own-sample-history.mjs';
import {observedSampleInquiry} from './observed-sample-inquiry.mjs';
import {observedCustodyChoice} from './observed-custody-choice.mjs';
import {createNativeOwnPoseContrastPort} from './native-own-pose-contrast-port.mjs';
import {bindVisibleCustodyMotorWithResolvedIdentity,createTentativeCustodyMotorMemory} from './bind-visible-custody-motor.mjs';
import {visibleCustodyTransition} from './visible-custody-transition.mjs';
import {learnedAmbientApproach,learnedAmbientStay} from './learned-ambient-intention.mjs';
import {createOwnLocalTransition} from './own-local-transition.mjs';
import {ozarkAgentSensation} from './source/src/ozark-agent-world.js';
import {enableResearchRecesses,researchRecessCues,researchRecessReport} from './source/src/research-recess-runtime.js';
import {sensedEnvironment} from './source/src/interoception.js';
import {createNativePeerNoChangePort} from './native-peer-no-change-port.mjs';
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
a.equal(mode,'admission-active');a.ok(Number.isSafeInteger(i)&&i>=0&&!!site);a.ok([900,1800].includes(seconds));a.equal(panel,"observation-pause-holdout");const recessArm=process.argv[10];a.equal(recessArm,'physical');const thermalArm=process.argv[11];a.ok(['active','withheld'].includes(thermalArm));const activation=process.argv[6];a.equal(activation,'shadow');const capacityArm=process.argv[8];a.equal(capacityArm,'active');const preparedArm=process.argv[9];a.equal(preparedArm,'shadow');
const g=createOzarkWorldGeometry(),s=createOzarkState(g,{communicationSeed:site.communication});
a.ok([74247,74248,74249,74250,74251,74252,74253,74254,74255,74256,74257,74258].includes(site.ecologySeed));
const eco=createOzarkEcology(g,site.ecologySeed,0,{finiteAquatic:true}),digest=createHash('sha256').update(JSON.stringify(eco)).digest('hex');a.equal(digest,site.ecologyDigest);validateOzarkEcology(eco,g,{seed:site.ecologySeed,elapsed:0,finiteAquatic:true});a.equal(createHash('sha256').update(JSON.stringify(eco)).digest('hex'),digest);s.environment.ecology=eco;const phenotypeArm=process.argv[16];a.ok(['ordinary','appearance','physical'].includes(phenotypeArm));if(phenotypeArm!=='ordinary')enableResearchFruitPhenotypes(eco,phenotypeArm);a.equal(createHash('sha256').update(JSON.stringify(eco)).digest('hex'),digest);
enableResearchRecesses(s.environment,g,recessArm);
const recessFrames=[],recessVisibility=new Map(),transitionModels=new Map(),transitionPrevious=new Map(),recessTransitions=[],recessForecasts=[];
s.agents=s.agents.map(({id})=>Object.assign(createNpc({id,mode:'discovery',seed:site.seed}),{position:{...site[id]}}));s.npc=s.agents[0];s.agents.forEach(n=>bindOzarkWorldAgent(n,g,s));
const residueArm=process.argv[7];a.equal(residueArm,'on');
if(residueArm==='on')for(const n of s.agents)enableResearchDigestiveResidues(n);
const socialOutputArm=process.argv[20];a.ok(['active','rank-withheld','memory-withheld','shadow'].includes(socialOutputArm));const detailArm=process.argv[19];a.ok(['active','rank-withheld','memory-withheld','shadow'].includes(detailArm));
const routeArm=process.argv[18];a.ok(["active","rank-withheld","memory-withheld","shadow"].includes(routeArm));const accessArm=process.argv[17];a.equal(accessArm,"shadow");a.ok(["disabled","shadow","active","rank-withheld","memory-withheld"].includes(accessArm));
const metabolicReceipts=[],digestiveTransfers=[],authenticBodyFeedback=[],witnessSeen=new Set();
function digestiveSnapshot(n){
 const f=n.physiology,rs=physicalDigestiveRows(f);
 return {at:n.elapsed,epoch:n.epoch,marker:f.researchDigestiveResidueVersion??null,pending:f.stomach.length,residues:f.researchDigestiveResidues?.length??0,mass:rs.reduce((s,x)=>s+x.remainingMassGrams,0),massIds:rs.map(x=>x.id),physical:rs.map(x=>({id:x.id,remainingMassGrams:x.remainingMassGrams,remainingKcal:x.remainingKcal,remainingWaterMl:x.remainingWaterMl,originalMassGrams:x.originalMassGrams,originalKcal:x.originalKcal,originalWaterMl:x.originalWaterMl,actionId:x.actionId,objectId:x.objectId,at:x.at})),totals:structuredClone(f.totals),body:bodySignals(n)};
}
let metabolicBefore=new Map();

const contrastScopes=new Map(),contrastObservations=[],contrastCalibrations=[];
const socialArm='withheld',sampleArm='multi',needArm=process.argv[12];a.equal(needArm,'withheld');
const needQueries=[],needCounts={},goalSnapshots=[];let needUsed=false;
const sampleWitnesses=new Map(),sampleQueries=[],sampleCounts={},sampleCueUsed=new Set();let sampleGateCount=0;
const socialQueries=[],socialCounts={};let socialUsed=false;
const bindingSlots=new Map(),bindingReports=[];
const looseOrigins=[],looseCustodies=[],looseSamples=[],looseScopes=new Map(),looseRecords=[],looseQueries=[];
const boundedOwn=(xs,r)=>{xs.push(r);const same=xs.filter(x=>x.actor===r.actor&&x.session===r.session&&x.epoch===r.epoch);if(same.length>128)xs.splice(xs.indexOf(same[0]),1);};
const contacts=[],rows=[],active=new Map(),requests=new Map(),verb=new Set(['strike','pull','grasp','inspect_object']);
const genome=createNativeGenome({peerEnabled:mode!=='peer-withheld',agencyEnabled:true,radialEnabled:true,socialEnabled:true,appraisalEnabled:true,expressionEnabled:true,consolidationEnabled:true,goalAccessEnabled:accessArm!=="disabled",motorFeasibilityEnabled:accessArm!=="disabled",planExpectationEnabled:accessArm!=="disabled"});
const admission=new Map(),admissionAccepted=[],motionSamples=new Map(),motionReceipts=[];
const jointArm=process.argv[14];a.ok(['active','withheld'].includes(jointArm));let jointUsed=false;const jointChoices=[];
const peerAppearanceArm=process.argv[15];a.ok(['active','withheld'].includes(peerAppearanceArm));let peerAppearanceUsed=false;const peerAppearanceObserved=[],peerAppearanceSelections=[],peerAppearancePrevious=new Map(),peerAppearanceMemory=new Map();
const noChangePorts=new Map(),noChangeObservations=[];
const learners=new Map(),chain=new Map(),chainReceipts=[],chainQueries=[],chainEnded=[],proposals=[],forecasts=[],stateHypotheses=[],bodySamples=[];
const memories=new Map(),scope=new Map(),accepted=[],menus=[],decisions=[],moves=[],pending=new Map(),chosen=new Map(),inFlight=new Map(),proofDiagnostics=[],diagnosticsSeen=new Set();
const key=t=>JSON.stringify(t);let tick=0,proposal=null;const bodyProposals=[],acquisitions=[],intentionEvents=[],waterEndpoints=[],waterFeedback=[],waterSeen=new Set();
// Exact live private access memory and one prospective choice; rank/memory
// withholding controls leave all earlier observations identical.
const routeOffers=[],routeDecisions=[],routeReceipts=[],routePending=new Map(),continuationOffers=[],planOffers=[],planAdmissions=[],planAccepted=[],planPorts=new Map(),motorReceipts=[],motorOffers=[],motorAdmissions=new Map(),motorPorts=new Map(),motorAccepted=[],accessPorts=new Map(),accessOffers=[],accessDecisions=[],accessReceipts=[],accessPayments=[],accessSubstitutions=[],accessPending=new Map(),accessTracked=new Map(),accessDisposers=[];let accessUsed=false,routeUsed=false;
const accessScope=(n,o)=>{const sc=scope.get(n.id);if(!sc||sc.epoch!==o.epoch||o.scene!==n.scene)return null;return {...sc,scene:o.scene};};
function chooseAccess(n,o){
 const sx=accessScope(n,o);if(!sx)return 0;const k=JSON.stringify(sx),port=learners.get(n.id)?.goalAccess?.get(sx);if(!port)return 0;if(!accessPorts.has(k))accessPorts.set(k,port);a.equal(accessPorts.get(k),port);const q={...sx,...o},z=port.read(q),eligible=z.reason==='eligible-reassessment';let selected=0,withheld=null,prospective=false;
 const mp=learners.get(n.id)?.motorFeasibility?.get(sx);if(mp){motorPorts.set(k,mp);const estimates=q.options.map(x=>x.initialMotor?mp.read(x.initialMotor):null);motorOffers.push({t:tick,actor:n.id,at:q.at,estimates});}
 const pp=learners.get(n.id)?.planExpectation?.get(sx);if(pp){planPorts.set(k,pp);const predictions=q.options.map(x=>x.observedPlan?pp.read(x.observedPlan):null);planOffers.push({t:tick,actor:n.id,at:q.at,predictions});const comparisons=q.options.map(x=>conditionalGoalContinuation(x.observedPlan,x.continuation,c=>pp.read(c)));continuationOffers.push({t:tick,actor:n.id,at:q.at,comparisons});}

 if(eligible&&accessArm!=='shadow'&&!accessUsed){prospective=true;if(accessArm==='active')selected=z.index;else if(accessArm==='memory-withheld'){const empty=createGoalAccessMemory(sx,()=>null);withheld=empty.read(q);empty.close();}else withheld={reason:'rank-withheld',authority:false};}
 if(eligible&&!accessOffers.some(x=>x.result.reason==='eligible-reassessment'))console.error('FIRST-ELIGIBLE-ACCESS',n.id,n.elapsed,z.index,JSON.stringify(o.options[z.index].action));
 const entry={t:tick,actor:n.id,query:structuredClone(q),result:structuredClone(z),selected,prospective,withheld,body:bodySignals(n),lifecycle:n.lifecycle,prior:eligible?port.inspect():null};
 accessOffers.push(entry);accessPending.set(n.id,entry);return selected;
}
const detailOffers=[],detailDecisions=[];let detailUsed=false,detailPending=null;
const sourcePorts=new Map(),sourceReceipts=[],sourceQueries=[],sourceRetired=[],sourceCounts={};
const sourceKey=s=>JSON.stringify([s.actor,s.session,s.epoch,s.scene]);
function sourcePort(sx){const k=sourceKey(sx),old=sourcePorts.get(sx.actor);if(!old||old.k!==k){if(old){sourceRetired.push({t:tick,scope:old.scope,records:old.port.inspect()});old.port.close();}sourcePorts.set(sx.actor,{k,scope:structuredClone(sx),port:createNativeSourceOutputPort(sx)});}return sourcePorts.get(sx.actor).port;}
function captureSource(contact){
 const sx={actor:contact.actorId,session:contact.begin.token.session,epoch:contact.begin.token.epoch,scene:contact.start.scene},sc=scope.get(contact.actorId);
 if(!sc||sc.epoch!==sx.epoch||sc.session!==sx.session||contact.end.scene!==sx.scene)return;
 const p=sourcePort(sx),z=p.record(contact);sourceCounts[z.reason]=(sourceCounts[z.reason]??0)+1;
 if(z.reason==='retained-own-source-output')sourceReceipts.push({t:contact.endTick,actor:sx.actor,record:p.inspect().at(-1),result:z});
}

const observedSourcePorts=new Map(),visibleOutputReceipts=[],visibleOutputQueries=[],visibleOutputCounts={},socialOutputOffers=[],socialOutputDecisions=[];let socialOutputUsed=false,socialOutputPending=null;
function observerSourcePort(sx){const k=sourceKey(sx),old=observedSourcePorts.get(sx.actor);if(!old||old.k!==k){old?.m.close();let permit=null;const m=createPrivateObservedSourceOutput(sx,(_,x)=>x===permit?x:null);observedSourcePorts.set(sx.actor,{k,scope:structuredClone(sx),m,receive(r){permit=r;try{return m.receive(r);}finally{permit=null;}}});}return observedSourcePorts.get(sx.actor);}
function captureVisibleOutput(f){
 const sc=scope.get(f.actor);if(!sc||sc.epoch!==f.epoch)return;
 const sx={...sc,scene:f.scene},b=frames.findLast(x=>x.actor===f.actor&&x.t===f.t-30),n=frames.findLast(x=>x.actor===f.actor&&x.t===f.t-15);
 if(!b||!n||!b.peer||n.peer?.id!==b.peer.id||f.peer?.id!==b.peer.id||b.peerMotor?.visibility!=='pose')return;
 const ownReach=[];for(const c of contacts.filter(x=>x.actorId===f.actor&&x.endTick<b.t&&x.begin.token.session===sx.session&&x.begin.token.epoch===sx.epoch&&x.start.scene===sx.scene)){const p=classifyTypedOutcome(f.actor,c);if(!p.ok||!['material-detached','custody-acquired'].includes(p.effect))continue;const o=c.start.objects.find(x=>x.id===c.request.targetId);if(o)ownReach.push(dist(c.start.position,o.position));}
 const ownTargets=[...contacts.filter(c=>c.actorId===f.actor&&c.t<=n.t&&c.endTick>b.t).map(c=>c.request.targetId),...Array.from(active.values()).filter(c=>c.actorId===f.actor&&c.t<=n.t).map(c=>c.request.targetId),...decisions.filter(c=>c.actor===f.actor&&c.t>b.t&&c.t<=n.t&&c.action?.targetId).map(c=>c.action.targetId)];
 const details=menus.filter(v=>v.view.actor===f.actor&&v.view.epoch===sx.epoch&&v.view.scene===sx.scene&&v.t<=n.t&&n.t-v.t<=600).flatMap(v=>v.view.objects.map(o=>({id:o.id,cue:cue(o),detail:o.appearance.details??null,t:v.t})));
 const result=visibleLooseOutput(sx,{before:b,after:n,confirm:f,ownReach,ownTargets,details});
 visibleOutputCounts[result.reason]=(visibleOutputCounts[result.reason]??0)+1;
 if(result.record){const z=observerSourcePort(sx).receive(result.record);a.equal(z.reason,'retained-tentative-observed-source-output');visibleOutputReceipts.push({t:f.t,actor:f.actor,record:result.record,result:z});}
}
function maybeObservedOutput(n,entry,sx){
 if(socialOutputUsed||socialOutputPending||proposal||agencyPending||capacityPending||preparedPending||capacityOffers.some(o=>o.actor===n.id))return undefined;
 const port=observerSourcePort(sx).m,v=entry.view,tr=entry.trace;
 const observations=port.inspect(),ownAttempts=decisions.filter(q=>q.actor===n.id&&q.epoch===sx.epoch&&q.t<tick&&q.action?.targetId).flatMap(q=>{
  const menu=menus.find(x=>x.t===q.t&&x.view.actor===n.id),c=contacts.find(x=>x.t===q.t&&x.actorId===n.id),scene=menu?.view.scene??c?.start.scene??frames.findLast(f=>f.actor===n.id&&f.epoch===q.epoch&&f.t<=q.t)?.scene;
  if(!scene)return [];const o=(menu?.view.objects??c?.start.objects??[]).find(o=>o.id===q.action.targetId);return [{actor:n.id,session:sx.session,epoch:sx.epoch,scene,at:q.at,target:q.action.targetId,cue:cue(o),motor:q.action.type}];});
 const options=tr.choices.map((c,i)=>{const o=v.objects.find(x=>x.id===c.action?.targetId&&x.scene===sx.scene);return {target:c.action?.targetId??null,cue:cue(o),score:c.score,admissible:!!o&&o.count>0&&o.motion==='still'&&dist(v.position,o.position)<=80&&!v.inventory.includes(o.id)&&i!==tr.sequence&&i!==tr.freeHand,informationAction:c.action?.type==='inspect_object'};});
 const base=tr.choices[0],baseCue=options[0]?.cue,knownBase=contacts.some(c=>{if(c.actorId!==n.id||c.endTick>=tick||c.begin.token.session!==sx.session||c.begin.token.epoch!==sx.epoch||c.start.scene!==sx.scene||c.request.type!==base.action.type)return false;const p=classifyTypedOutcome(n.id,c),o=c.start.objects.find(x=>x.id===c.request.targetId);return p.ok&&['material-detached','custody-acquired'].includes(p.effect)&&cue(o)===baseCue;});
 const args={at:entry.at,bodySafe:bodyAllows(entry.body,entry.lifecycle),protectedRank:false,knownBase,options,observations,ownAttempts},r=observedOutputInquiry(sx,args);
 let selected=0,withheld=null,prospective=false;
 if(r.reason==='eligible-observed-output-inquiry'&&socialOutputArm!=='shadow'){
  prospective=true;socialOutputUsed=true;if(socialOutputArm==='active')selected=r.index;else if(socialOutputArm==='memory-withheld')withheld=observedOutputInquiry(sx,{...args,observations:[]});else withheld={reason:'rank-withheld',authority:false};
  console.error('FIRST-OBSERVED-OUTPUT-INQUIRY',n.id,entry.at,r.index,JSON.stringify(tr.choices[r.index].action));
 }
 const rec={t:tick,actor:n.id,scope:sx,at:entry.at,body:entry.body,result:r,selected,prospective,withheld,args:prospective?args:null,choices:prospective?structuredClone(tr.choices):null};socialOutputOffers.push(rec);if(prospective)socialOutputPending=rec;
 return selected>0?selected:undefined;
}
function maybeDetailInquiry(n,entry,sx){
 if(detailUsed||detailPending||proposal||agencyPending||capacityPending||preparedPending||capacityOffers.some(o=>o.actor===n.id))return undefined;
 const model=sourcePort(sx),prior=model.inspect();
 const v=entry.view,tr=entry.trace,options=tr.choices.map((c,i)=>{const o=v.objects.find(x=>x.id===c.action?.targetId);return {target:c.action?.targetId??null,motor:c.action?.type,cue:cue(o),detail:typeof o?.appearance?.details==='string'&&o.appearance.details?o.appearance.details:null,score:c.score,admissible:!!o&&['inspect_object','strike','grasp','pull','catch'].includes(c.action.type)&&(i===0||['inspect_object','strike','grasp','pull'].includes(c.action.type))&&o.scene===sx.scene&&o.count>0&&o.motion==='still'&&dist(v.position,o.position)<=80&&!v.inventory.includes(o.id)&&i!==tr.sequence&&i!==tr.freeHand};});
 const forecasts=options.map(o=>model.read({...sx,source:o.target,sourceCue:o.cue,detail:o.detail,motor:o.motor,at:entry.at})),alreadyTried=options.map(o=>decisions.some(x=>x.actor===sx.actor&&x.epoch===sx.epoch&&x.t<tick&&x.action?.targetId===o.target&&x.action.type===o.motor));
 const base=options[0],knownBase=model.inspect().some(e=>e.completedAt<entry.at&&e.sourceCue===base?.cue&&e.detail===base?.detail&&e.motor===base?.motor);
 const args={options,forecasts,alreadyTried,bodySafe:bodyAllows(entry.body,entry.lifecycle),protectedRank:false,knownBase},result=sourceDetailInquiry(args);
 let selected=0,withheld=null,prospective=false;
 if(result.reason==='eligible-detail-inquiry'&&detailArm!=='shadow'){
  prospective=true;detailUsed=true;if(detailArm==='active')selected=result.index;
  else if(detailArm==='memory-withheld'){const blank=createPrivateSourceOutputMemory(sx,()=>null);withheld=sourceDetailInquiry({...args,forecasts:options.map(o=>blank.read({...sx,source:o.target,sourceCue:o.cue,detail:o.detail,motor:o.motor,at:entry.at})),knownBase:false});blank.close();}
  else withheld={reason:'rank-withheld',authority:false};
  console.error('FIRST-DETAIL-INQUIRY',n.id,entry.at,result.index,JSON.stringify(tr.choices[result.index].action));
 }
 const rec={t:tick,actor:n.id,scope:sx,at:entry.at,body:entry.body,result,selected,prospective,withheld,args,prior:prospective?prior:null,choices:structuredClone(tr.choices)};detailOffers.push(rec);
 if(prospective)detailPending=rec;
 return selected>0?selected:undefined;
}
function chooseObservedRoute(n,o){
 const sx=accessScope(n,o);if(!sx)return 0;const k=JSON.stringify(sx),pp=learners.get(n.id)?.planExpectation?.get(sx),mp=learners.get(n.id)?.motorFeasibility?.get(sx);if(!pp||!mp)return 0;
 planPorts.set(k,pp);motorPorts.set(k,mp);
 const forecasts=o.options.map(x=>pp.read(x.observedPlan)),base=o.options[0].observedPlan,w=base.waypoints[0],baseLocal=mp.read({at:o.at,motor:base.motor,ground:base.ground,terrain:w.terrain,body:base.body,start:base.start,target:w.point}),body=bodySignals(n),priorAccess=accessPending.get(n.id)?.result??null;
 const bodySafe=!['urgent','distressed'].includes(body.overall)&&!['winded','exhausted'].includes(body.stamina)&&body.energy!=='depleted'&&!['hurting','severe'].includes(body.pain)&&!body.thermal.startsWith('dangerously');
 const args={options:o.options,forecasts,bodySafe,recentNetProgress:priorAccess?.reason==='recent-net-progress',maximumFirstSeconds:NPC_RULES.maxActionSeconds,baseLocal},result=sameEndpointRouteChoice(args);let selected=0,prospective=false,withheld=null;
 if(result.reason==='eligible-same-endpoint-route-reassessment'&&!routeUsed&&routeArm!=='shadow'){
  prospective=true;
  if(routeArm==='active')selected=result.index;
  else if(routeArm==='memory-withheld'){const blank=createNativePlanExpectationPort(sx);withheld=sameEndpointRouteChoice({...args,forecasts:o.options.map(x=>blank.read(x.observedPlan)),baseLocal:null});blank.close();}
  else withheld={reason:'rank-withheld',authority:false};
  console.error('FIRST-ELIGIBLE-SAME-ENDPOINT',n.id,n.elapsed,result.index,JSON.stringify(o.options[result.index].recipe));
 }
 const entry={t:tick,actor:n.id,query:{...sx,...o},forecasts,baseLocal,body,priorAccess,result,selected,prospective,withheld};routeOffers.push(entry);routePending.set(n.id,entry);return selected;
}
function linkObservedRouteDecision(n,d){
 const r=routePending.get(n.id);if(!r)return;routePending.delete(n.id);a.equal(r.t,tick);
 if(!same(d.action,r.query.options[r.selected].action)||d.need!=='food'){routeDecisions.push({...r,actual:structuredClone(d.action),actualNeed:d.need,substituted:true});return;}
 if(r.prospective){a.ok(!routeUsed);routeUsed=true;}routeDecisions.push({...r,actual:structuredClone(d.action),actualNeed:d.need,substituted:false});
}
function linkAccessDecision(n,d){linkObservedRouteDecision(n,d);const g=accessPending.get(n.id);if(!g)return;accessPending.delete(n.id);a.equal(g.t,tick);if(!same(d.action,g.query.options[g.selected].action)||d.need!=='food'){accessSubstitutions.push({...g,actual:structuredClone(d.action),actualNeed:d.need,reason:'native-higher-priority-substitution'});return;}if(g.prospective){a.ok(!accessUsed);accessUsed=true;}accessDecisions.push({...g,actual:structuredClone(d.action),need:d.need});}
function captureAccess(n,t,row){if(accessArm==='disabled'||!row.token)return;const key=JSON.stringify(row.token);
 if(row.kind==='request'){motorAdmissions.set(key,{begin:structuredClone(row)});const ds=accessDecisions.filter(g=>g.actor===n.id&&g.t===t&&g.query.epoch===row.token.epoch);if(ds.length===1)accessTracked.set(key,{decision:ds[0],begin:structuredClone(row)});return;}
 if(row.kind==='dispatch-return'){const m=motorAdmissions.get(key);if(m&&row.admitted&&!row.threw&&['move','swim','climb'].includes(row.normalizedRequest?.type)){m.dispatch=structuredClone(row);const witness=readResearchMotorAdmission(n);if(witness&&witness.actor===n.id&&witness.scene===m.begin.start.scene&&witness.epoch===row.token.epoch&&witness.startedAt===m.begin.start.at&&same(witness.action,row.normalizedRequest)&&same(witness.observedPlan.start,m.begin.start.position)&&witness.observedPlan.waypoints.length===row.route?.length&&same(witness.observedPlan.waypoints.at(-1)?.point,row.route?.endpoint)){const sx={actor:n.id,session:row.token.session,epoch:row.token.epoch,scene:witness.scene},pp=learners.get(n.id)?.planExpectation?.get(sx);if(pp){planPorts.set(JSON.stringify(sx),pp);const prediction=pp.read(witness.observedPlan);planAdmissions.push({t,actor:n.id,token:row.token,witness,prediction});}}}else motorAdmissions.delete(key);const rec=accessTracked.get(key);if(!rec)return;if(row.admitted&&!row.threw&&same(row.normalizedRequest,rec.decision.actual))rec.dispatch=structuredClone(row);else{accessTracked.delete(key);accessReceipts.push({t,actor:n.id,decisionTick:rec.decision.t,token:row.token,status:'not-admitted',row:structuredClone(row)});}return;}
 if(row.kind==='censored'){motorAdmissions.delete(key);const rec=accessTracked.get(key);if(rec){accessTracked.delete(key);accessReceipts.push({t,actor:n.id,decisionTick:rec.decision.t,token:row.token,status:'censored',row:structuredClone(row)});}return;}
 if(row.kind!=='completion')return;
 const motor=takeResearchMotor(n,row.eventId),payment=takeResearchGoalAccessPayment(n,row.eventId),admission=motorAdmissions.get(key);motorAdmissions.delete(key);
 if(motor){motorReceipts.push({t,actor:n.id,token:row.token,motor});const sx={actor:n.id,session:row.token.session,epoch:row.token.epoch,scene:motor.scene},mp=learners.get(n.id)?.motorFeasibility?.get(sx);if(mp){motorPorts.set(JSON.stringify(sx),mp);const z=mp.record(admission?.begin,admission?.dispatch,row,motor,payment);motorAccepted.push({t,actor:n.id,event:row.eventId,reason:z.reason,retained:z.retained??null,unresolved:z.unresolved??null});}const pp=learners.get(n.id)?.planExpectation?.get(sx);if(pp){planPorts.set(JSON.stringify(sx),pp);planAccepted.push({t,actor:n.id,event:row.eventId,...pp.record(admission?.begin,admission?.dispatch,row,motor,payment)});}}
 if(payment)accessPayments.push({t,actor:n.id,payment});
 const rg=motor?routeDecisions.find(g=>!g.substituted&&g.actor===n.id&&g.query.at===motor.startedAt&&same(g.actual,motor.action)):null;if(rg)routeReceipts.push({t,actor:n.id,decisionTick:rg.t,token:row.token,event:row.eventId,admissionExact:same(rg.query.options[rg.selected].path,motor.path),selected:rg.selected,actualPath:motor.path,result:motor.result,payment});
 const rec=accessTracked.get(key);if(!rec)return;accessTracked.delete(key);const sx={actor:n.id,session:row.token.session,epoch:row.token.epoch,scene:rec.decision.query.scene},port=accessPorts.get(JSON.stringify(sx));const accepted=rg&&rg.selected>0&&same(rg.query.options[rg.selected].path,motor.path)?{reason:'alternate-route-separate-physical-experience',authority:false}:port?.record(rec.decision,rec.begin,rec.dispatch,row,payment)??{reason:'closed-or-missing-scope',authority:false};accessReceipts.push({t,actor:n.id,decisionTick:rec.decision.t,token:row.token,status:accepted.reason,record:accepted.record??null,completion:structuredClone(row),payment});
}
const hypotheses=[],agencyOnsets=[],agencyEnded=[],agencyOffers=[],agencyUsed=new Map();let agencyPending=null;
const heldHandlingFrames=[],heldGesturePorts=new Map();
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
const thermalGoals=new Map(),thermalUsed=new Set(),thermalOffers=[],thermalQueries=[],thermalDecisions=[],thermalReceipts=[],thermalCounts={};let thermalPending=null;
function thermalFrame(n){
 const sc=scope.get(n.id);if(!sc||sc.epoch!==n.epoch||n.lifecycle!=='AWAKE'||isSleeping(n))return null;
 const sx={actor:n.id,session:sc.session,epoch:n.epoch,scene:n.scene},ambient=sensedEnvironment({...n,sensation:ozarkAgentSensation(n,s.environment)}),body=bodySignals(n);
 return {...sx,t:tick,at:n.elapsed,position:{...n.position},lifecycle:n.lifecycle,body,ambient,cues:researchRecessCues(n,s.environment,NPC_RULES.visionRadius),strain:body.thermal.includes('cold')||body.thermal==='shivering'?n.thermal.cold:n.thermal.hot};
}
function earlierOwnSamples(sx,t){return ownSampleHistory(sx,t,{rows,menus,contacts,decisions});}
function goalSnapshot(n,phase,action,need,receipt=null){
 const run=n.discovery?.run??null,tech=run?n.discovery.techniques?.find(x=>x.id===run.techniqueId):null,sc=scope.get(n.id);
 return {t:tick,actor:n.id,epoch:n.epoch,scene:n.scene,at:n.elapsed,phase,action:structuredClone(action),need,body:bodySignals(n),run:structuredClone(run),technique:tech?structuredClone({id:tech.id,sourceId:tech.sourceId,steps:tech.steps,successes:tech.successes,failures:tech.failures,confidence:tech.confidence}):null,ambient:sc?structuredClone(thermalGoals.get(JSON.stringify({...sc,scene:n.scene}))??null):null,inventory:[...n.inventory.items],receipt:receipt?structuredClone(receipt):null};
}
const spatialModels=new Map(),spatialFrames=new Map(),spatialQueries=[],spatialRoutes=[];let spatialPending=null;
const locationFrames=[];
function ownSpatialCues(n){
 if(n.lifecycle!=='AWAKE'||isSleeping(n))return [];
 const p=perceive(n,s.environment),held=new Set(p.inventory.items),objects=p.objects.filter(o=>o.scene===n.scene&&o.motion==='still'&&!held.has(o.id)&&Number.isFinite(o.position?.x)&&Number.isFinite(o.position?.y)&&dist(o.position,n.position)<=NPC_RULES.visionRadius+1e-8&&['shape','texture','color'].every(k=>typeof o.appearance?.[k]==='string'));
 // All personally seen stationary appearances; no category, source
 // value, species, composition, or physical affordance enters this list.
 const projected=objects.map(o=>({id:o.id,position:{...o.position},appearance:{shape:o.appearance.shape,texture:o.appearance.texture,color:o.appearance.color},motion:o.motion}));
 const cues=[...researchRecessCues(n,s.environment,NPC_RULES.visionRadius),...projected];
 return [...new Map(cues.map(c=>[c.id,c])).values()].sort((a,b)=>a.id.localeCompare(b.id));
}


const noveltyArm=process.argv[13];a.ok(['multi','single','withheld'].includes(noveltyArm));let firstActivationUsed=false,noveltyPending=null;const noveltyQueries=[],noveltyDecisions=[],ownSelectionRecords=[],shadowReservations=[];
const locationHistories=new Map(),shadowSeen=new Set();
function ownHistory(sx){
 const k=JSON.stringify(sx);if(!locationHistories.has(k)){let permit=null;const model=createOwnLocationInquiryHistory(sx,(_,r)=>r===permit?r:null);locationHistories.set(k,{model,record(r){permit=r;try{return model.receive(r);}finally{permit=null;}}});}
 return locationHistories.get(k);
}
const shadowKey=(sx,c)=>JSON.stringify([sx.actor,sx.session,sx.epoch,sx.scene,c.id,c.position]);

function spatialScope(f){return {actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene};}
function receiveSpatial(f){
 if(!f.session)return;const sx=spatialScope(f),k=JSON.stringify(sx),old=spatialModels.get(f.actor);
 if(!old||old.k!==k){old?.model.close();spatialModels.set(f.actor,{k,model:createVisibleLocationFamiliarity(sx)});}
 spatialModels.get(f.actor).model.receive(f);spatialFrames.set(f.actor,f);
}
function maybePeerAppearance(n,entry,sx){
 if(peerAppearanceUsed||proposal||agencyPending||capacityPending||preparedPending||capacityOffers.some(o=>o.actor===n.id))return undefined;
 const memory=peerAppearanceMemory.get(JSON.stringify(sx))??[],own=contacts.filter(c=>c.actorId===n.id&&c.endTick<tick).map(c=>attest(n.id,c)).filter(r=>r&&r.session===sx.session&&r.epoch===sx.epoch&&r.scene===sx.scene),hist=decisions.filter(d=>d.actor===n.id&&d.epoch===n.epoch&&d.t<tick);
 const z=peerHeldAppearanceInquiry(sx,entry,memory,own,hist,false);if(z.reason!=='eligible')return undefined;
 peerAppearanceUsed=true;peerAppearanceSelections.push({t:tick,at:n.elapsed,actor:n.id,scope:sx,z,activate:peerAppearanceArm==='active'});
 if(peerAppearanceArm==='withheld')return undefined; // shadow observation must not protect later native ranks
 a.equal(proposal,null);proposal={t:tick,actor:n.id,epoch:n.epoch,scene:n.scene,at:n.elapsed,scope:scope.get(n.id),base:entry.trace.choices[0],proposal:{...z,kind:'peer-held-appearance-inquiry',assemblyModule:'peer-held-appearance'},prior:chain.get(n.id).inspect(),priorOutcomes:own};
 return peerAppearanceArm==='active'?z.index:undefined;
}
const visibilityPorts=new Map();function visibilityPort(sx){const k=JSON.stringify(sx);if(!visibilityPorts.has(k))visibilityPorts.set(k,createNativeVisibilityContinuityPort(sx));return visibilityPorts.get(k);}
const changeWindowPorts=new Map();function changeWindowPort(sx){const k=JSON.stringify(sx);if(!changeWindowPorts.has(k))changeWindowPorts.set(k,createNativeObservedChangeWindowPort(sx));return changeWindowPorts.get(k);}
const interventionPorts=new Map();function interventionPort(sx){const k=JSON.stringify(sx);if(!interventionPorts.has(k))interventionPorts.set(k,createNativeInterventionInformationPort(sx));return interventionPorts.get(k);}
let peerRoutePending=null;const peerRouteQueries=[],peerRouteCounts={};const peerRouteInc=k=>peerRouteCounts[k]=(peerRouteCounts[k]??0)+1;
const hooks={
 observePeerRoute(n,data){
  if(data.phase==='query'){
   peerRoutePending=null;peerRouteInc('called');const sc=scope.get(n.id),prior=frames.findLast(f=>f.actor===n.id&&f.t<tick);
   if(!sc||!prior||!prior.awake||prior.epoch!==n.epoch||prior.scene!==n.scene||tick-prior.t>15||!same(prior.position,n.position)||!prior.peer?.id){peerRouteInc('no-current-prior-peer-frame');return null;}
   const now=frame(n,tick);if(!now.awake||now.peer?.id!==prior.peer.id){peerRouteInc('peer-not-continuously-visible');return null;}
   const distance=dist(now.position,now.peer.position);if(distance<=80){peerRouteInc('already-near-peer');return null;}
   const sx={...sc,scene:n.scene},priorAppearance=(peerAppearanceMemory.get(JSON.stringify(sx))??[]).filter(h=>h.peer===now.peer.id&&h.t<tick).length;
   peerRoutePending={actor:n.id,scope:sx,t:tick,at:n.elapsed,position:now.position,peer:now.peer,prior:{t:prior.t,at:prior.at,position:prior.position,peer:prior.peer},distance,body:bodySignals(n),lifecycle:n.lifecycle,priorAppearance};
   return {id:now.peer.id,position:now.peer.position};
  }
  if(data.phase==='route'){
   a.equal(data.rngUnchanged,true);if(!peerRoutePending)return;
   const q=peerRoutePending;peerRoutePending=null;const protectedRank=data.protected||!!(proposal||agencyPending||capacityPending||preparedPending||noveltyPending);
   peerRouteQueries.push({...q,route:data.result,alreadyOffered:data.alreadyOffered,base:data.base,protected:protectedRank,recoveryProtected:data.recoveryProtected,authority:false});peerRouteInc('actual-peer-route-query');visibilityPort(q.scope).query(q);const info=changeWindowPort(q.scope).query(q);interventionPort(q.scope).query(q,info);
  }
 },

 observeSpatial(n,data){
  const f=spatialFrames.get(n.id),slot=spatialModels.get(n.id);
  if(data.phase==='query'){
   spatialPending=null;
   if(!f||!slot||n.lifecycle!=='AWAKE'||!same(f.body,bodySignals(n))||!same(f.position,n.position)||f.epoch!==n.epoch||f.scene!==n.scene)return [];
   const z=slot.model.query({...spatialScope(f),t:tick,at:n.elapsed,position:n.position});
   a.equal(z.authority,false);const candidates=z.candidates;
   const visible=ownSpatialCues(n);
   const sx=spatialScope(f),h=ownHistory(sx);
   const paidOwn=new Set(contacts.filter(r=>r.actorId===n.id&&r.endTick<tick&&r.completion?.token.session===f.session&&r.completion.token.epoch===f.epoch&&r.start.scene===n.scene&&r.completion.result.durationSeconds>0).map(r=>r.request.targetId));
   const current=candidates.filter(c=>!paidOwn.has(c.id)&&visible.some(v=>v.id===c.id&&same(v.position,c.position)&&same([v.appearance.shape,v.appearance.texture,v.appearance.color],c.appearance))&&h.model.available({...sx,id:c.id,position:c.position,t:tick,at:n.elapsed}).reason==='not-selected-in-retained-history'&&!shadowSeen.has(shadowKey(sx,c))).sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id)).slice(0,16);
   if(current.length){spatialPending={t:tick,actor:n.id,at:n.elapsed,scope:spatialScope(f),body:bodySignals(n),position:{...n.position},frameTick:f.t,candidates:current,selected:data.selected};spatialQueries.push(spatialPending);}
   return current;
  }
  if(data.phase==='routes'){
   a.equal(data.rngUnchanged,true);
   let z=null;
   if(spatialPending){
    a.equal(spatialPending.actor,n.id);a.equal(spatialPending.t,tick);a.deepEqual(spatialPending.selected,data.selected);spatialRoutes.push({...spatialPending,result:data.result});
    const q=spatialPending,base=data.base;
    const own=(memories.get(n.id)?.inspect()??[]).filter(r=>r.actor===q.actor&&r.session===q.scope.session&&r.epoch===q.scope.epoch&&r.at<q.at);
    const target=base.action.targetId??base.origin?.objectId??null;
    const known=!!target&&own.some(r=>r.target===target&&r.kind==='change'&&(base.action.type==='move'||r.verb===base.action.type));
    const protectedRank=data.protected||!!(proposal||agencyPending||capacityPending||preparedPending);
    const v={...q.scope,at:q.at,position:q.position,body:q.body,lifecycle:n.lifecycle,optional:true,protected:protectedRank,used:false,currentKnownUseful:known,base:{action:base.action,score:base.score},candidates:q.candidates,routes:data.result};
    z=assessSpatialNovelty(q.scope,v,(_,r)=>data.result.find(x=>same(x,r))??null);a.equal(z.authority,false);
    noveltyQueries.push({t:tick,actor:n.id,scope:q.scope,v,z,recoveryProtected:data.recoveryProtected===true});
    if(z.reason==='eligible'){a.equal(noveltyPending,null);const activate=noveltyArm==='multi'||noveltyArm==='single'&&!firstActivationUsed;noveltyPending={t:tick,actor:n.id,scope:q.scope,v,z,activate};}
   }
   spatialPending=null;return noveltyPending?.activate&&z?.reason==='eligible'?z:undefined;
  }
 },
 chooseThermal(n,data){
  if(data.phase==='query'){
   const f=thermalFrame(n);if(!f)return null;const sx={actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene},k=JSON.stringify(sx),model=transitionModels.get(k),goal=thermalGoals.get(k);
   const choice=goal?learnedAmbientStay(f,goal):thermalUsed.has(k)?{reason:'first-approach-used'}:model?learnedAmbientApproach(f,model.recall):{reason:'no-own-memory'};
   thermalCounts[choice.reason]=(thermalCounts[choice.reason]??0)+1;
   if(choice.reason!=='eligible')return null;
   thermalQueries.push({t:tick,actor:n.id,k,frame:f,choice,prior:model?.inspect()??[],goal:goal?structuredClone(goal):null});
   return choice;
  }
  if(data.phase==='native-option'){
   const q=thermalQueries.findLast(x=>x.t===tick&&x.actor===n.id&&same(x.choice,data.offer));a.ok(q);a.equal(thermalPending,null);
   thermalPending={...q,action:data.action,arm:thermalArm};
   thermalOffers.push(thermalPending);
   return thermalArm==='active';
  }
  return false;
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
   if(!capacityUsed){
    const cap=nativeCapacityOpportunity({...sc,scene:v.scene},entry,entry.body,n.lifecycle,owned,menus,decisions,rows);
    if(cap.reason==='eligible'){
     a.equal(capacityPending,null);capacityUsed=true;capacityPending={t:tick,actor:n.id,scope:{...sc,scene:v.scene},body:entry.body,prior:owned,offer:cap,arm:capacityArm};
     return capacityArm==='active'?cap.index:undefined;
    }
   }
   if(sampleArm==='single'&&sampleGateCount>0||sampleCueUsed.size>=64||capacityPending||preparedPending||capacityOffers.some(o=>o.actor===n.id))return undefined;
   const sx={...sc,scene:v.scene},ws=sampleWitnesses.get(JSON.stringify(sx))??[];

   const usedKey=JSON.stringify([sc.actor,sc.session,sc.epoch]),used=agencyUsed.get(usedKey)??new Set();
   const agency=agencyInquiry({...entry,actualMatch:true,need:'understanding'},entry.body,n.lifecycle,agencyOnsets.filter(e=>e.session===sc.session&&e.epoch===sc.epoch),decisions,used,intentionEvents);
   const admissionModel=admission.get(n.id);
   const adm=admissionModel?admissionOpportunity(entry,sx,admissionModel,decisions.filter(d=>d.actor===n.id&&d.epoch===n.epoch&&d.t<tick)):null;
   if(agency.reason==='eligible'||adm?.reason==='eligible')return undefined;
   const priorOwn=contacts.filter(c=>c.actorId===n.id&&c.endTick<tick).map(c=>attest(n.id,c)).filter(r=>r&&r.session===sc.session&&r.epoch===sc.epoch&&r.scene===v.scene);
   const chains=chainReceipts.filter(x=>x.t<tick&&x.record.actor===n.id&&x.record.session===sc.session&&x.record.epoch===sc.epoch&&x.record.scene===v.scene).map(x=>x.record),samples=earlierOwnSamples(sx,tick);
   const sample=observedSampleInquiry(sx,entry,ws,chains,samples,priorOwn,false);
   if(sample.reason==='eligible'&&sampleCueUsed.has(JSON.stringify([sx,sample.cue]))){sampleCounts['prior-social-cue-opportunity']=(sampleCounts['prior-social-cue-opportunity']??0)+1;return undefined;}
   sampleCounts[sample.reason]=(sampleCounts[sample.reason]??0)+1;
   sampleQueries.push({t:tick,actor:n.id,scope:sx,reason:sample.reason,...(sample.reason==='eligible'?{sample,entry,ws:structuredClone(ws),chains,samples,priorOwn}:{} )});
   if(sample.reason==='eligible'){
    sampleGateCount++;sampleCueUsed.add(JSON.stringify([sx,sample.cue]));a.equal(proposal,null);
    proposal={t:tick,actor:n.id,epoch:n.epoch,scene:v.scene,at:n.elapsed,scope:sc,base:entry.trace.choices[0],proposal:{...sample,kind:'observed-sample-inquiry',assemblyModule:'social-sampling'},prior:chains,priorOutcomes:priorOwn};
    return sampleArm!=='withheld'?sample.index:undefined;
   }
   if(needUsed||n.discovery.run)return undefined;
   const z=needMatchedHeldSample(sx,entry,chains,priorOwn,false);
   needCounts[z.reason]=(needCounts[z.reason]??0)+1;
   needQueries.push({t:tick,actor:n.id,scope:sx,reason:z.reason,...(z.reason==='eligible'?{z,entry,chains,priorOwn}:{} )});
   if(z.reason!=='eligible')return undefined;
   needUsed=true;a.equal(proposal,null);
   proposal={t:tick,actor:n.id,epoch:n.epoch,scene:v.scene,at:n.elapsed,scope:sc,base:entry.trace.choices[0],proposal:{...z,kind:'need-matched-held-sample',assemblyModule:'own-body-judgment'},prior:chains,priorOutcomes:priorOwn};
   return needArm==='active'?z.index:undefined;
  }
  a.equal(proposal,null);proposal={t:tick,actor:n.id,epoch:n.epoch,scene:v.scene,at:n.elapsed,scope:sc,base:entry.trace.choices[0],proposal:p,prior:owned,priorOutcomes:own};
  if(mode==='unified-active')return p.index;
 },
 chooseAdmission(n,cs,sequence,freeHand){
  if(proposal||agencyPending)return undefined;
  const v=view(n),sc=scope.get(n.id),model=admission.get(n.id);
  if(!sc||!model||sc.epoch!==n.epoch)return undefined;
  const recordScope={...sc,scene:v.scene},entry={t:tick,at:n.elapsed,view:v,records:memories.get(n.id).inspect(),trace:{choices:cs,selected:0,sequence,freeHand},body:bodySignals(n),lifecycle:n.lifecycle};
  let p=admissionOpportunity(entry,recordScope,model,decisions.filter(d=>d.actor===n.id&&d.epoch===n.epoch&&d.t<tick));
  if(p.reason!=='eligible'){
   if(socialUsed||capacityPending||preparedPending||capacityOffers.some(o=>o.actor===n.id))return undefined;
   const slot=bindingSlots.get(JSON.stringify(recordScope)),observations=slot?.model.inspect()??[];
   if(!observations.length)return undefined;
   // All-life actor-owned receipt history is a conservative experimental
   // veto (never a source of another individual's result or a new action).
   const prior=contacts.filter(c=>c.actorId===n.id&&c.endTick<tick).map(c=>attest(n.id,c)).filter(r=>r&&r.session===sc.session&&r.epoch===sc.epoch&&r.scene===v.scene);
   const hist=decisions.filter(d=>d.actor===n.id&&d.epoch===n.epoch&&d.t<tick);
   const social=observedCustodyChoice(recordScope,entry,observations,prior,hist,false);
   socialCounts[social.reason]=(socialCounts[social.reason]??0)+1;
   socialQueries.push({t:tick,actor:n.id,scope:recordScope,reason:social.reason,...(social.reason==='eligible'?{social,entry,observations,prior,hist}:{} )});
   if(social.reason!=='eligible')return undefined;
   socialUsed=true;
   a.equal(proposal,null);proposal={t:tick,actor:n.id,epoch:n.epoch,scene:v.scene,at:n.elapsed,scope:sc,base:entry.trace.choices[0],proposal:{...social,kind:'social-custody-choice',assemblyModule:'social-observation'},prior:chain.get(n.id).inspect(),priorOutcomes:prior};
   return socialArm==='active'?social.index:undefined;
  }
  if(!jointUsed){
   const hist=decisions.filter(d=>d.actor===n.id&&d.epoch===n.epoch&&d.t<tick),own=learners.get(n.id).inspect();
   const z=jointAdmissionEffect(entry,recordScope,model,hist,own,(_,r)=>{
    const c=contacts.find(c=>c.actorId===r.actor&&c.completion.token.session===r.session&&c.completion.token.epoch===r.epoch&&c.completion.eventId===r.event&&c.endTick<tick);
    return c?attest(r.actor,c):null;
   });
   if(z.reason==='eligible'){a.deepEqual(z.original,p);jointUsed=true;jointChoices.push({t:tick,at:n.elapsed,actor:n.id,scope:recordScope,z,activate:jointArm==='active'});if(jointArm==='active')p={...p,index:z.index,gap:z.gap,choice:z.choice,admission:z.admission,joint:z};}
  }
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
 choosePeerHeld(n,cs,sequence,freeHand){
  if(proposal||agencyPending||capacityPending||preparedPending||capacityOffers.some(o=>o.actor===n.id))return undefined;
  const v=view(n),sc=scope.get(n.id);if(!sc||sc.epoch!==n.epoch)return undefined;
  const sx={...sc,scene:v.scene},entry={t:tick,at:n.elapsed,view:v,records:memories.get(n.id).inspect(),trace:{choices:cs,selected:0,sequence,freeHand},body:bodySignals(n),lifecycle:n.lifecycle};
  const earlier=maybePeerAppearance(n,entry,sx);if(Number.isSafeInteger(earlier))return earlier;return maybeObservedOutput(n,entry,sx);
 },
 chooseDetail(n,cs,sequence,freeHand){
  if(proposal||agencyPending||capacityPending||preparedPending||capacityOffers.some(o=>o.actor===n.id))return undefined;
  const v=view(n),sc=scope.get(n.id);if(!sc||sc.epoch!==n.epoch)return undefined;
  const sx={...sc,scene:v.scene},entry={t:tick,at:n.elapsed,view:v,records:memories.get(n.id).inspect(),trace:{choices:cs,selected:0,sequence,freeHand},body:bodySignals(n),lifecycle:n.lifecycle};
  return maybeDetailInquiry(n,entry,sx);
 },
 observeLate(n,trace){
  menuBodies.push({t:tick,actor:n.id,body:bodySignals(n),lifecycle:n.lifecycle});
  a.ok(!pending.has(n.id));a.ok(trace.selected>=0&&trace.selected<trace.choices.length);
  const v=view(n),sc=scope.get(n.id),records=sc?.epoch===n.epoch?memories.get(n.id).inspect():[];
  const tried=[...new Set(Object.keys(n.discovery.trials||{}).map(k=>k.split('|')[0]))];
  const entry={t:tick,at:n.elapsed,view:v,records,tried,trace};
  if(sc){const sx={...sc,scene:v.scene},port=sourcePort(sx),qs=[];
   for(const [index,c] of trace.choices.entries()){const o=v.objects.find(x=>x.id===c.action?.targetId&&x.scene===v.scene);if(!o||!cue(o)||v.inventory.includes(o.id))continue;const q={...sx,source:o.id,sourceCue:cue(o),detail:typeof o.appearance.details==='string'&&o.appearance.details?o.appearance.details:null,motor:c.action.type,at:n.elapsed},prediction=port.read(q);const peerPrediction=observerSourcePort(sx).m.read(q);qs.push({index,q,prediction,peerPrediction});}
   if(qs.length)sourceQueries.push({t:tick,actor:n.id,scope:sx,at:n.elapsed,selected:trace.selected,queries:qs});
  }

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
  linkAccessDecision(n,d);
  const event={t:tick,actor:n.id,epoch:n.epoch,at:n.elapsed,action:structuredClone(d.action),need:d.need};decisions.push(event);goalSnapshots.push(goalSnapshot(n,'decision',d.action,d.need));
  if(noveltyPending){
   const g=noveltyPending;a.equal(g.t,tick);a.equal(g.actor,n.id);a.equal(d.need,'understanding');a.deepEqual(d.action,g.activate?g.z.choice.action:g.z.base.action);
   noveltyDecisions.push({...g,actual:structuredClone(d.action)});
   const c={id:g.z.choice.id,position:g.z.choice.location};
   if(g.activate){
    firstActivationUsed=true;
    const evidence={...g.scope,...c,t:tick,at:n.elapsed,action:g.z.choice.action,actual:d.action,provenance:'own-native-selected-spatial-inquiry'};
    const recorded=ownHistory(g.scope).record(evidence);a.equal(recorded.reason,'own-selection');ownSelectionRecords.push({t:tick,actor:n.id,record:recorded.record});
   }else{
    const k=shadowKey(g.scope,c);a.ok(!shadowSeen.has(k));shadowSeen.add(k);shadowReservations.push({t:tick,actor:n.id,scope:g.scope,...c,provenance:'experiment-only-withheld-opportunity',authority:false});
   }
   noveltyPending=null;
  }
  if(thermalPending){
   a.equal(thermalPending.actor,n.id);a.equal(thermalPending.t,tick);
   const p=thermalPending,matched=d.need==='thermal'&&same(d.action,p.action);
   thermalDecisions.push({...p,actual:structuredClone(d.action),need:d.need,matched});
   if(p.choice.kind==='approach'){
    thermalUsed.add(p.k);
    if(thermalArm==='active'&&matched)thermalGoals.set(p.k,{cue:p.choice.cue,expectation:p.choice.expectation,mode:p.choice.mode,arrived:false,waits:0,formedAt:p.frame.at});
   }else if(thermalArm==='active'&&matched){const g=thermalGoals.get(p.k);a.ok(g?.arrived);g.waits++;}
   thermalPending=null;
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
  if(socialOutputPending){a.equal(socialOutputPending.actor,n.id);a.equal(socialOutputPending.t,tick);a.ok(actualMatch&&d.need==='understanding');a.equal(entry.trace.selected,socialOutputPending.selected);a.deepEqual(d.action,socialOutputPending.choices[socialOutputPending.selected].action);socialOutputDecisions.push({...socialOutputPending,actual:structuredClone(d.action),need:d.need,actualMatch});socialOutputPending=null;}
  if(detailPending){a.equal(detailPending.actor,n.id);a.equal(detailPending.t,tick);a.ok(actualMatch&&d.need==='understanding');a.equal(entry.trace.selected,detailPending.selected);a.deepEqual(d.action,detailPending.choices[detailPending.selected].action);detailDecisions.push({...detailPending,actual:structuredClone(d.action),need:d.need,actualMatch});detailPending=null;}

  const ownInterventionScope=scope.get(n.id);if(ownInterventionScope)interventionPorts.get(JSON.stringify({...ownInterventionScope,scene:n.scene}))?.decision(event,actualMatch);
  menus.push({...entry,alternatives,actual:structuredClone(d.action),actualMatch,need:d.need});
  if(proposal){
   a.equal(proposal.actor,n.id);a.equal(proposal.t,tick);
   a.ok(actualMatch&&d.need==='understanding');a.equal(entry.trace.selected,(mode==='admission-active'&&proposal.proposal.kind==='admission-reuse'||peerAppearanceArm==='active'&&proposal.proposal.kind==='peer-held-appearance-inquiry'||socialArm==='active'&&proposal.proposal.kind==='social-custody-choice'||sampleArm!=='withheld'&&proposal.proposal.kind==='observed-sample-inquiry'||needArm==='active'&&proposal.proposal.kind==='need-matched-held-sample')?proposal.proposal.index:0);
   proposals.push({...proposal,actual:structuredClone(d.action),need:d.need,selected:entry.trace.selected,actualMatch});
   proposal=null;
  }
  if(pick.origin&&actualMatch&&d.need==='understanding'){
   a.ok(!chosen.has(n.id));chosen.set(n.id,{entry,choice:pick,alternative:alternatives.find(x=>x.index===entry.trace.selected)});
  }
 }
};
const rt=new PopulationRuntime(s,{cardinal:false,experimentalDiscovery:hooks});rt.startActionCapture({capacity:256});
if(accessArm!=="disabled")for(const n of s.agents){accessDisposers.push(registerResearchGoalAccess(n,o=>chooseAccess(n,o)));accessDisposers.push(registerResearchObservedRoute(n,o=>chooseObservedRoute(n,o)));}
const stopExpressionWitness=subscribeConsumption(s.environment.ecology,event=>{
 for(const n of s.agents){
  const sc=scope.get(n.id),expression=learners.get(n.id)?.expression;
  if(!sc||!expression||n.lifecycle!=='AWAKE'||isSleeping(n)||event.actorId===n.id||event.scene!==n.scene||event.source.scene!==n.scene)continue;
  if([event.actorPosition,event.source.position].some(p=>dist(n.position,p)>NPC_RULES.visionRadius||!actorLineOfSight(n,n.position,p)))continue;
  const c=cue(event.source);if(!c)continue;const witness={...sc,scene:n.scene,peer:event.actorId,sourceTarget:event.source.id,sourceCue:c,at:n.elapsed};
  const res=expression.witness(witness);if(res){expressionWitnesses.push({t:tick,actor:n.id,...res});contrastScopes.get(n.id)?.witness(witness,res.id);
   const sx={...sc,scene:n.scene},k=JSON.stringify(sx),rs=sampleWitnesses.get(k)??[];
   rs.push({...sx,peer:witness.peer,sourceTarget:witness.sourceTarget,sourceCue:witness.sourceCue,t:tick,at:witness.at,provenance:'visible-peer-sample'});if(rs.length>64)rs.shift();sampleWitnesses.set(k,rs);
  }
 }
});
const stopTransferAudit=subscribeResearchDigestiveTransfer(s.environment.ecology,event=>digestiveTransfers.push({t:tick,event}));
try{
 for(let t=1;t<=Math.round(seconds/CONFIG.fixedStep);t++){
  tick=t;metabolicBefore=new Map();
  for(const n of s.agents)if(['sample','drink'].includes(n.active?.request?.type))metabolicBefore.set(n.id,digestiveSnapshot(n));
  s.elapsed+=CONFIG.fixedStep;rt.tick(CONFIG.fixedStep);
  presentation.update({actors:s.agents,materials:s.environment.ecology.materials,describe:(id,actorId)=>describeEcologyObject(s.environment.ecology,id,{actorId})});
  if(t%15===0)for(const n of s.agents){
   frames.push(frame(n,t));
   const other=s.agents.find(o=>o!==n),see=p=>dist(n.position,p)<=NPC_RULES.visionRadius&&actorLineOfSight(n,n.position,p);
   const own=projectHeldHandling(n,n,sceneHeldHandling(n,s.environment.ecology),NPC_RULES.visionRadius,see,{self:true}),peer=projectHeldHandling(n,other,sceneHeldHandling(other,s.environment.ecology),NPC_RULES.visionRadius,see);
   const heldFrame={t,actor:n.id,epoch:n.epoch,scene:n.scene,own,peer};heldHandlingFrames.push(heldFrame);
   heldGesturePorts.get(n.id)?.frame(heldFrame,frames.at(-1).peer?.id??null);
   const awake=n.lifecycle==='AWAKE'&&!isSleeping(n),cues=awake?researchRecessCues(n,s.environment,NPC_RULES.visionRadius):[];
   // Capture visible cues and actor's own local ambient/body sensations,
   // never pass hidden roof membership or world climate into learner.
   const sc=scope.get(n.id),ambient=awake?sensedEnvironment({...n,sensation:ozarkAgentSensation(n,s.environment)}):sensedEnvironment(n);
   const v={t,actor:n.id,session:sc?.session??null,epoch:n.epoch,scene:n.scene,at:n.elapsed,position:{...n.position},awake,cues,ambient,body:bodySignals(n)};
   if(sc&&sc.epoch===n.epoch){
    const sx={actor:n.id,session:sc.session,epoch:n.epoch,scene:n.scene},k=JSON.stringify(sx),radius=NPC_RULES.tileSize/2;
    if(!transitionModels.has(k))transitionModels.set(k,createOwnLocalTransition(sx,{nearRadius:radius,visionRadius:NPC_RULES.visionRadius}));
    const model=transitionModels.get(k),previous=transitionPrevious.get(k),near=cues.filter(c=>dist(v.position,c.position)<=radius);
    // Forecast from only an earlier still-visible feature and prior OWN
    // context before current ambient feedback enters the memory.
    if(awake&&previous?.awake&&v.at-previous.at<=.35&&near.length===1){
     const c=near[0],old=previous.cues.find(x=>x.id===c.id&&same(x.position,c.position)&&same(x.appearance,c.appearance));
     if(old&&dist(previous.position,old.position)>radius){
      const query={...sx,at:v.at,appearance:[old.appearance.shape,old.appearance.texture,old.appearance.color],context:[previous.ambient.weather,previous.ambient.timeOfDay],ambient:[previous.ambient.warmth,previous.ambient.wind,previous.ambient.precipitation]};
      const estimate=model.recall(query);if(estimate)recessForecasts.push({t,actor:n.id,cue:c.id,beforeAt:previous.at,query,estimate});
     }
    }
    const learned=model.receive(v);if(learned)recessTransitions.push({t,...learned});
    transitionPrevious.set(k,v);
   }
   if(cues.length||recessVisibility.get(n.id))recessFrames.push(v);const location={...v,cues:ownSpatialCues(n)};locationFrames.push(location);receiveSpatial(location);
   recessVisibility.set(n.id,cues.length>0);
  }
  for(const {actorId,capture:c} of rt.drainActionCapture()){
   a.equal(c.counters.errors,0);a.equal(c.counters.dropped,0);const n=s.agents.find(x=>x.id===actorId);
   if(n.proofRetentionError&&!diagnosticsSeen.has(actorId+'|'+n.proofRetentionError)){diagnosticsSeen.add(actorId+'|'+n.proofRetentionError);proofDiagnostics.push({t,actorId,error:n.proofRetentionError});}
   const prev=scope.get(actorId);if(!prev||prev.session!==c.session||prev.epoch!==n.epoch){const oldChain=chain.get(actorId);if(oldChain)chainEnded.push({actor:actorId,t,stats:oldChain.stats(),records:oldChain.inspect()});const oldAgency=learners.get(actorId)?.agency;if(oldAgency)agencyEnded.push({actor:actorId,t,stats:oldAgency.stats(),records:oldAgency.inspect()});
      const oldObserverSource=observedSourcePorts.get(actorId);if(oldObserverSource){oldObserverSource.m.close();observedSourcePorts.delete(actorId);}
      const oldSource=sourcePorts.get(actorId);if(oldSource){sourceRetired.push({t,scope:oldSource.scope,records:oldSource.port.inspect()});oldSource.port.close();sourcePorts.delete(actorId);}
      const individual=genome.open({actor:actorId,session:c.session,epoch:n.epoch});scope.set(actorId,individual.scope);contrastScopes.get(actorId)?.close();contrastScopes.set(actorId,createNativeOwnPoseContrastPort(individual.scope));noChangePorts.get(actorId)?.close();noChangePorts.set(actorId,createNativePeerNoChangePort(individual.scope));admission.get(actorId)?.close();admission.set(actorId,createNativeAdmission({...individual.scope,scene:n.scene}));
      memories.set(actorId,individual.proof);const learner=individual.lifetime;learners.set(actorId,learner);chain.set(actorId,individual.body);heldGesturePorts.set(actorId,createNativeHeldGesturePort(individual.scope));for(const d of decisions.filter(d=>d.t===t&&d.actor===actorId&&d.epoch===n.epoch)){learner.noteDecision(d);learner.agency?.decision(d);learner.social?.noteDecision(d);}}
   for(const row of c.rows){captureAccess(n,t,row);heldGesturePorts.get(actorId)?.capture(t,row);
    const sx=scope.get(actorId);if(sx)interventionPorts.get(JSON.stringify({...sx,scene:n.scene}))?.capture(t,row);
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
     goalSnapshots.push(goalSnapshot(n,'completion',row.request??null,null,{token:row.token,eventId:row.eventId,result:row.result}));
     const receiptRows=rows.filter(x=>x.actorId===actorId&&key(x.row.token)===k);
     const thermalReq=receiptRows.find(x=>x.row.kind==='request'),thermalDec=thermalReq?thermalDecisions.find(x=>x.actor===actorId&&x.matched&&x.t===thermalReq.t&&same(x.action,row.request)):null;
     if(thermalDec){
      const dis=receiptRows.find(x=>x.row.kind==='dispatch-return')?.row,g=thermalGoals.get(thermalDec.k);
      const exact=!!(dis?.admitted&&!dis.threw&&row.link==='exact-active-or-synchronous-request'&&same(dis.normalizedRequest,row.request)&&thermalReq.row.start.at===thermalDec.frame.at&&same(thermalReq.row.start.position,thermalDec.frame.position)&&thermalReq.row.token.session===thermalDec.frame.session&&row.end.epoch===thermalDec.frame.epoch&&row.end.scene===thermalDec.frame.scene&&row.result.durationSeconds>0);
      const endingStrain=thermalDec.choice.mode==='cold'?n.thermal.cold:n.thermal.hot;
      const receipt={t:tick,actor:actorId,decisionTick:thermalDec.t,token:row.token,exact,receipt:structuredClone(row),startingStrain:thermalDec.frame.strain,endingStrain,actualAmbient:sensedEnvironment(n),body:bodySignals(n)};
      thermalReceipts.push(receipt);
      if(g&&exact&&thermalDec.choice.kind==='approach'&&row.result.ok===true&&row.result.code==='ARRIVED'&&row.arrival?.reported===true&&dist(row.end.position,g.cue.position)<=NPC_RULES.tileSize/2){
       g.arrived=true;g.arrivedAt=row.end.at;
      }else if(g&&exact&&thermalDec.choice.kind==='stay'&&row.result.ok===true&&row.result.code==='WAITED'){
       g.lastPaidWait={endedAt:row.end.at,startingStrain:receipt.startingStrain,endingStrain,event:row.eventId};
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
     if(active.has(k)){const at=active.get(k);active.delete(k);const contact={...at,endTick:t,end:view(n),completion:row,liveExperiment:structuredClone(n.discovery.experiments.find(x=>x.actionId===row.eventId)??null),liveEvent:structuredClone(n.memory.experience.find(x=>x.id===row.eventId)??null)};contacts.push(contact);captureSource(contact);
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
    learners.get(n.id)?.appraisal?.body(record);learners.get(n.id)?.expression?.body(record);contrastScopes.get(n.id)?.body(record);}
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
   captureVisibleOutput(f);
   const actor=f.actor,learner=learners.get(actor),result=learner?.step(f,[...active.values()].filter(c=>c.actorId===actor&&c.begin.token.epoch===f.epoch));
   const agency=learner?.agency?.frame(f);if(agency?.reason==='unexpected-displacement'){agencyOnsets.push({session:agency.session,...agency.event});learner?.appraisal?.agency({session:agency.session,...agency.event},f.at);}
   const radial=learner?.radial?.frame(f);if(radial){radialLearned.push(...radial.learned);radialFull.push(...radial.fullQueries);radialPrefix.push(...radial.prefixQueries);}
   const noChange=noChangePorts.get(actor),full=radial?.fullQueries??[],sc=scope.get(actor);
   if(sc&&sc.epoch===f.epoch){
    const sx={actor,session:sc.session,epoch:sc.epoch,scene:f.scene},k=JSON.stringify(sx),old=peerAppearancePrevious.get(k);peerAppearancePrevious.set(k,f);visibilityPort(sx).frame(f);
    const priorChangeFrame=frames.findLast(z=>z.actor===actor&&z.t<f.t&&z.epoch===f.epoch&&z.scene===f.scene),ownChangeOverlap=priorChangeFrame?[...contacts.filter(c=>c.actorId===actor&&c.completion.token.epoch===f.epoch&&c.start.scene===f.scene&&c.t<=f.t&&c.endTick>priorChangeFrame.t).map(c=>c.request.targetId),...[...active.values()].filter(c=>c.actorId===actor&&c.begin.token.epoch===f.epoch&&c.t<=f.t).map(c=>c.request.targetId)]:[];changeWindowPort(sx).frame(f,ownChangeOverlap);interventionPorts.get(JSON.stringify(sx))?.frame(f,changeWindowPort(sx).witnessesAt(f.t));
    if(old){const overlapping=contacts.some(c=>c.actorId===actor&&c.completion.token.epoch===f.epoch&&c.start.scene===f.scene&&c.t<=f.t&&c.endTick>old.t)||[...active.values()].some(c=>c.actorId===actor&&c.begin.token.epoch===f.epoch&&c.start.scene===f.scene&&c.t<=f.t)||old.ownLocalContact?.visibility==='radius'||f.ownLocalContact?.visibility==='radius';
     const z=observePeerNewHeldAppearance(old,f,overlapping);if(z.reason==='new-visible-peer-held-item'){const ev={...z,session:sx.session},mem=peerAppearanceMemory.get(k)??[];mem.push(ev);if(mem.length>64)mem.shift();peerAppearanceMemory.set(k,mem);peerAppearanceObserved.push(ev);}}
   }

   if(noChange&&sc){
    const episodes=full.length?contacts.filter(c=>c.actorId===actor&&c.completion.token.session===sc.session&&c.completion.token.epoch===sc.epoch&&c.start.scene===f.scene).map(c=>({actor,epoch:sc.epoch,scene:f.scene,target:c.request.targetId,start:c.t,end:c.endTick})):[];
    if(full.length){episodes.push(...[...active.values()].filter(c=>c.actorId===actor&&c.begin.token.session===sc.session&&c.begin.token.epoch===sc.epoch&&c.start.scene===f.scene).map(c=>({actor,epoch:sc.epoch,scene:f.scene,target:c.request.targetId,start:c.t,end:f.t})));episodes.push(...decisions.filter(d=>d.actor===actor&&d.epoch===sc.epoch&&d.t>=Math.min(...full.map(q=>q.begin))&&d.t<=f.t&&d.action?.targetId).map(d=>({actor,epoch:sc.epoch,scene:f.scene,target:d.action.targetId,start:d.t,end:d.t})));}
    noChangeObservations.push(...noChange.frame(f,full,episodes));
   }
   const social=learner?.social?.frame(f,radial?.prefixQueries??[]);if(social){socialPredictions.push(...social.predictions);socialRegistered.push(...social.registrations);socialObserved.push(...social.observed);}

   if(result?.observed)hypotheses.push(result.observed);
   if(result?.state?.reason==='visible-custody-transition'){
    const h=result.state;stateHypotheses.push(h);
    if(sc){
     const sx={actor,session:sc.session,epoch:sc.epoch,scene:f.scene},k=JSON.stringify(sx);
     if(!bindingSlots.has(k)){let permit=null;const model=createTentativeCustodyMotorMemory(sx,(id,x)=>id===actor&&x===permit?x:null);bindingSlots.set(k,{model,receive(x){permit=x;try{return model.remember(x)}finally{permit=null}}});}
     const r=full.find(q=>q.actor===actor&&q.peer===h.peer&&q.t===h.t),fr=r?frames.filter(q=>q.actor===actor&&q.t>=r.begin&&q.t<=r.t):[];
     const episodes=contacts.filter(c=>c.actorId===actor&&c.completion.token.session===sc.session&&c.completion.token.epoch===sc.epoch&&c.start.scene===f.scene).map(c=>({actor,epoch:sc.epoch,scene:f.scene,target:c.request.targetId,start:c.t,end:c.endTick}));
     episodes.push(...[...active.values()].filter(c=>c.actorId===actor&&c.begin.token.session===sc.session&&c.begin.token.epoch===sc.epoch&&c.start.scene===f.scene).map(c=>({actor,epoch:sc.epoch,scene:f.scene,target:c.request.targetId,start:c.t,end:f.t})));
     const verified=fr.length>=2?visibleCustodyTransition(fr.at(-2),fr.at(-1),episodes.filter(x=>x.start<=h.t&&x.end>h.begin).map(x=>x.target)):null;
     const z=bindVisibleCustodyMotorWithResolvedIdentity(sx,h,r,fr,episodes,(id,x)=>id===actor&&x===h&&verified&&JSON.stringify(verified)===JSON.stringify(h)?verified:null);
     const record=z.record?bindingSlots.get(k).receive(z.record):null;
     bindingReports.push({h,recognition:r??null,result:z,record});
    }
   }
  }
  for(const n of s.agents){const events=learners.get(n.id)?.appraisal?.flush()??[];appraisalEvents.push(...events);learners.get(n.id)?.expression?.stateEvents(events);contrastScopes.get(n.id)?.stateEvents(events);}
  if(t%15===0){
   const fs0=frames.slice(-s.agents.length),poses=new Map(fs0.map(f=>[f.actor,learners.get(f.actor)?.appraisal?.pose(f.scene,f.at)??null]));
   for(const f of fs0){const other=fs0.find(o=>o.actor===f.peer?.id),visible=other?.awake?poses.get(other.actor):null;const ex=learners.get(f.actor)?.expression?.frame(f,poses.get(f.actor),visible);if(ex?.observation)expressionObservations.push(ex.observation);if(ex?.calibration)expressionCalibrations.push(ex.calibration);const cx=contrastScopes.get(f.actor)?.frame(f,poses.get(f.actor),visible?poses.get(f.peer.id):null);if(cx?.observation)contrastObservations.push(cx.observation);if(cx?.calibration)contrastCalibrations.push(cx.calibration);}
  }
  for(const port of interventionPorts.values())port.flush(t);
  if(t%3600===0)console.error(mode,Math.round(t/60),'sim seconds');
  if(t%600===0)for(const n of s.agents)bodySamples.push({t,actor:n.id,epoch:n.epoch,lifecycle:n.lifecycle,body:bodySignals(n),physiology:structuredClone(n.physiology),position:{...n.position}});
  if(s.agents.some(n=>n.lifecycle==='COLLAPSED')){console.error('native collapse, stopping fresh-life horizon at',t);break;}
 }
 for(const m of inFlight.values())moves.push({...m,outcome:{reason:'horizon-censored'}});
 const finalEco=s.environment.ecology,hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),finalEcologyDigest=hash(finalEco);
 validateOzarkEcology(finalEco,g,{seed:site.ecologySeed,elapsed:s.environment.elapsed,finiteAquatic:true});a.equal(hash(finalEco),finalEcologyDigest);
 const ecologyValidation={accepted:true,digest:finalEcologyDigest,elapsed:s.environment.elapsed,plants:finalEco.plants.length,animals:finalEco.animals.length,materials:finalEco.materials.length};
 writeLargeJson(panel+'-social-output-'+socialOutputArm+'-'+phenotypeArm+'-'+i+'.json',{site,phenotypeArm,accessArm,routeArm,detailArm,socialOutputArm,socialOutputOffers,socialOutputDecisions,visibleOutputReceipts,visibleOutputCounts,sourceReceipts,sourceQueries,sourceRetired,sourceCounts,sourceFinal:[...sourcePorts.values()].map(x=>({scope:x.scope,records:x.port.inspect()})),routeOffers,routeDecisions,routeReceipts,accessOffers,accessDecisions,accessReceipts,accessPayments,accessSubstitutions,continuationOffers,planOffers,planAdmissions,planAccepted,planHistory:Object.fromEntries([...planPorts].map(([k,p])=>[k,p.inspect()])),motorReceipts,motorOffers,motorAccepted,motorHistory:Object.fromEntries([...motorPorts].map(([k,p])=>[k,p.inspect()])),accessHistory:Object.fromEntries([...accessPorts].map(([k,p])=>[k,p.inspect()])),phenotypeReport:researchFruitReport(s.environment.ecology),heldHandlingFrames,heldGestureLive:[...heldGesturePorts.values()].map(p=>p.finish()),interventionLive:[...interventionPorts.values()].map(x=>x.finish()),observedChangeLive:[...changeWindowPorts.values()].map(x=>x.finish()),visibilityLive:[...visibilityPorts.values()].map(x=>x.finish()),peerRouteQueries,peerRouteCounts,jointArm,jointChoices,peerAppearanceArm,peerAppearanceObserved,peerAppearanceSelections,locationFrames,noveltyArm,noveltyQueries,noveltyDecisions,ownSelectionRecords,shadowReservations,spatialQueries,spatialRoutes,needArm,needQueries,needCounts,goalSnapshots,sampleArm,sampleQueries,sampleCounts,socialArm,socialQueries,socialCounts,contrastObservations,contrastCalibrations,contrastStats:Object.fromEntries([...contrastScopes].map(([a,p])=>[a,{stats:p.stats(),memory:p.inspect()}])),bindingReports,bindingStats:Object.fromEntries([...bindingSlots].map(([k,v])=>[k,v.model.inspect()])),plannedSeconds:seconds,seconds:s.elapsed,residueArm,capacityArm,capacityOffers,recessArm,thermalArm,thermalQueries,thermalCounts,thermalOffers,thermalDecisions,thermalReceipts,thermalGoals:Object.fromEntries(thermalGoals),recessFrames,recessTransitions,recessForecasts,recessReport:researchRecessReport(s.environment),preparedArm,preparedOffers,preparedEvents,noChangeObservations,noChangeStats:Object.fromEntries([...noChangePorts].map(([actor,p])=>[actor,{stats:p.stats(),records:p.inspect()}])),metabolicReceipts,digestiveTransfers,authenticBodyFeedback,ecologyValidation,looseRecords,looseQueries,motionReceipts,admissionAccepted,admissionStats:Object.fromEntries([...admission].map(([actor,m])=>[actor,m.stats()])),contacts,rows,final:s.agents.map(n=>({id:n.id,epoch:n.epoch,elapsed:n.elapsed,position:n.position,physiology:n.physiology,inventory:n.inventory,discovery:n.discovery,experience:n.memory.experience})),accepted,menus,decisions,moves,proofDiagnostics,frames,menuBodies,hypotheses,stateHypotheses,proposals,forecasts,bodySamples,chainReceipts,chainQueries,chainEnded,intentionEvents,agencyOnsets,agencyEnded,agencyOffers,radialLearned,radialFull,radialPrefix,socialPredictions,socialRegistered,socialObserved,appraisalEvents,expressionObservations,expressionCalibrations,expressionWitnesses,expressionStats:Object.fromEntries([...learners].map(([a,l])=>[a,{stats:l.expression?.stats(),state:l.expression?.inspect()}])),appraisalStats:Object.fromEntries([...learners].map(([a,l])=>[a,l.appraisal?.stats()])),archiveForecasts,archiveStats:Object.fromEntries([...learners].map(([a,l])=>[a,{stats:l.consolidation?.stats(),memory:l.consolidation?.inspect()}])),socialStats:Object.fromEntries([...learners].map(([a,l])=>[a,{stats:l.social?.stats(),memory:l.social?.inspect()}])),radialStats:Object.fromEntries([...learners].map(([a,l])=>[a,{stats:l.radial?.stats(),memory:l.radial?.inspect()}])),agencyStats:Object.fromEntries([...learners].map(([actor,l])=>[actor,{stats:l.agency?.stats(),records:l.agency?.inspect()}])),waterEndpoints,waterFeedback,chainStats:Object.fromEntries([...chain].map(([actor,l])=>[actor,{stats:l.stats(),records:l.inspect()}])),learnerStats:Object.fromEntries([...learners].map(([actor,l])=>[actor,l.stats()]))});
}finally{try{for(const x of sourcePorts.values()){sourceRetired.push({t:tick,scope:x.scope,records:x.port.inspect()});x.port.close();}for(const x of observedSourcePorts.values())x.m.close();for(const f of accessDisposers)f();for(const p of accessPorts.values())p.close();stopTransferAudit();stopExpressionWitness();rt.dispose();}finally{genome.dispose();}}
