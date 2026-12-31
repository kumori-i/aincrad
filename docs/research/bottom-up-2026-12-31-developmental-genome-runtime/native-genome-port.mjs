import {createDevelopmentalGenome} from './developmental-genome.mjs';
import {createLifetimeLearner} from './lifetime-learner.mjs';
import {createLiveBodyChainCollector} from './live-body-chain.mjs';
import {createShadowMemory} from './shadow-memory.mjs';
import {outcomes,attest} from './native-prediction-port.mjs';
// Aincrad supplies attestation and sensor/peer behavior; the inherited
// genome factory owns the individual construction and retirement boundary.
export function createNativeGenome({peerEnabled=true}={}){
 return createDevelopmentalGenome({
  categories:outcomes,attestOutcome:attest,
  createProofPort:s=>createShadowMemory(s.actor,s.session,s.epoch),
  createLifetimePort:(s,outcomeModel)=>createLifetimeLearner(s.actor,s.session,s.epoch,{peerEnabled,outcomeModel}),
  createBodyPort:(s,makeBodyMemory)=>createLiveBodyChainCollector(s.actor,s.session,s.epoch,{makeBodyMemory})
 });
}
