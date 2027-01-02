// Express the already-tested timing memory within an individual's inherited
// developmental lifecycle. The host provides attestation of actual personal
// body feedback; no model instance, learned content, or world identity is
// inherited from another actor.
import {createOwnDelayedEffectMemory} from './own-delayed-effect.mjs';
import {createScenePortRegistryFactory} from './scene-port-registry.mjs';
export function createDelayedEffectModule(attest,{sceneLimit}={}){
 if(typeof attest!=='function')throw TypeError('trusted body feedback attestation required');
 const open=createScenePortRegistryFactory(scope=>createOwnDelayedEffectMemory(scope,attest),sceneLimit===undefined?{}:{sceneLimit});
 return Object.freeze({id:'delayedEffect',requires:Object.freeze([]),create:({scope})=>open(scope)});
}
