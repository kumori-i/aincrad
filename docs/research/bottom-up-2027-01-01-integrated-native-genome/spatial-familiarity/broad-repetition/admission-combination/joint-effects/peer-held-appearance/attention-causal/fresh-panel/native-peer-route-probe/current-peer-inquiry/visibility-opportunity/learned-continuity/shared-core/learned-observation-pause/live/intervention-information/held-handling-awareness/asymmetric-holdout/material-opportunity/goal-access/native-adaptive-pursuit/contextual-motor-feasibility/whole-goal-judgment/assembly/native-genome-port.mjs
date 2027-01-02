import {createNativePlanExpectationPort} from './native-plan-expectation-port.mjs';
import {createNativeMotorFeasibility} from './native-motor-feasibility-port.mjs';
import {createScenePortRegistryFactory} from './scene-port-registry.mjs';
import {createNativeGoalAccessPort} from './native-goal-access-port.mjs';
import {createNativeAppraisalPort} from './native-appraisal-port.mjs';
import {createNativeExpressionPort} from './native-expression-port.mjs';
import {createNativeConsolidationPort} from './native-consolidation-port.mjs';
import {createNativeSocialAnticipationPort} from './native-social-anticipation-port.mjs';
import {createNativeRadialPort} from './native-radial-port.mjs';
import {createNativeAgencyPort} from './native-agency-port.mjs';
import {createModularDevelopmentalGenome} from './modular-developmental-genome.mjs';
import {createLifetimeLearner} from './lifetime-learner.mjs';
import {createLiveBodyChainCollector} from './live-body-chain.mjs';
import {createShadowMemory} from './shadow-memory.mjs';
import {outcomes,attest} from './native-prediction-port.mjs';
// Aincrad supplies attestation and sensor/peer behavior; the inherited
// genome factory owns the individual construction and retirement boundary.
export function createNativeGenome({peerEnabled=true,agencyEnabled=false,radialEnabled=false,socialEnabled=false,appraisalEnabled=false,expressionEnabled=false,consolidationEnabled=false,goalAccessEnabled=false,motorFeasibilityEnabled=false,planExpectationEnabled=false}={}){
 const modules=[];
 if(agencyEnabled)modules.push({id:'agency',requires:[],create:({scope})=>createNativeAgencyPort(scope)});
 if(radialEnabled)modules.push({id:'radial',requires:[],create:({scope})=>createNativeRadialPort(scope)});
 if(socialEnabled)modules.push({id:'social',requires:['radial'],create:({scope,outcome})=>createNativeSocialAnticipationPort(scope,outcome)});
 if(appraisalEnabled)modules.push({id:'appraisal',requires:['agency'],create:({scope})=>createNativeAppraisalPort(scope)});
 if(expressionEnabled)modules.push({id:'expression',requires:['appraisal'],create:({scope})=>createNativeExpressionPort(scope)});
 if(planExpectationEnabled){const make=createScenePortRegistryFactory(createNativePlanExpectationPort);modules.push({id:'planExpectation',requires:[],create:({scope})=>make(scope)});}
 if(motorFeasibilityEnabled){const make=createScenePortRegistryFactory(createNativeMotorFeasibility);modules.push({id:'motorFeasibility',requires:[],create:({scope})=>make(scope)});}
 if(goalAccessEnabled){const make=createScenePortRegistryFactory(createNativeGoalAccessPort);modules.push({id:'goalAccess',requires:[],create:({scope})=>make(scope)});}
 if(consolidationEnabled)modules.push({id:'consolidation',requires:[],create:({scope})=>createNativeConsolidationPort(scope)});

 return createModularDevelopmentalGenome({
  categories:outcomes,attestOutcome:attest,
  createProofPort:s=>createShadowMemory(s.actor,s.session,s.epoch),
  createLifetimePort:(s,outcomeModel)=>createLifetimeLearner(s.actor,s.session,s.epoch,{peerEnabled,outcomeModel}),
  createBodyPort:(s,makeBodyMemory)=>createLiveBodyChainCollector(s.actor,s.session,s.epoch,{makeBodyMemory})
 },{modules});
}
