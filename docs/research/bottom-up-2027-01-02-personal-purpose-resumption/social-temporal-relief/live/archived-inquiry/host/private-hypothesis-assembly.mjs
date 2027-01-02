import {createPrivateHypothesisArchive} from './private-hypothesis-archive.mjs';
import {createScenePortRegistryFactory} from './scene-port-registry.mjs';
// Inherited construction, individual lifetime, no shared acquired memories.
export function createHypothesisArchiveModule(attest,{sceneLimit}={}){
 if(typeof attest!=='function')throw TypeError('trusted observer hypothesis attestation required');
 const open=createScenePortRegistryFactory(s=>createPrivateHypothesisArchive(s,attest),sceneLimit===undefined?{}:{sceneLimit});
 return Object.freeze({id:'hypothesisArchive',requires:Object.freeze([]),create:({scope})=>open(scope)});
}
