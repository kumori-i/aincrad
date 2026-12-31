import {createGeneralSpecificPredictor} from './general-specific.mjs';
import {createBodyChainMemory} from './body-chain-memory.mjs';
import {arbitrateGenome} from './unified-arbitration.mjs';

const validScope=s=>typeof s?.actor==='string'&&s.actor.length>0&&typeof s.session==='string'&&s.session.length>0&&Number.isSafeInteger(s.epoch)&&s.epoch>=0;
const sameScope=(a,b)=>a?.actor===b?.actor&&a?.session===b?.session&&a?.epoch===b?.epoch;
const key=s=>JSON.stringify([s.session,s.epoch]);
const hasClose=x=>x&&typeof x.close==='function';

/**
 * Create one developmental runtime from inherited mechanisms and trusted
 * host port factories. No world, shared learned state, or trained weights.
 * Only actual host-attested scope changes instantiate a new individual.
 */
export function createDevelopmentalGenome({categories,attestOutcome,createBodyPort,createLifetimePort,createProofPort}){
 if(!Array.isArray(categories)||categories.length<2||typeof attestOutcome!=='function'||typeof createBodyPort!=='function'||typeof createLifetimePort!=='function'||typeof createProofPort!=='function')throw new TypeError('Missing trusted developmental ports');
 const labels=[...categories],individuals=new Map(),retired=new Map();
 let disposed=false;
 function retire(actor){
  const previous=individuals.get(actor);if(!previous)return false;
  individuals.delete(actor);
  const ids=retired.get(actor)??new Set();ids.add(key(previous.session.scope));retired.set(actor,ids);previous.close();return true;
 }
 function open(raw){
  if(disposed||!validScope(raw))throw new Error('Invalid or disposed developmental scope');
  const scope=Object.freeze({actor:raw.actor,session:raw.session,epoch:raw.epoch}),old=individuals.get(scope.actor);
  if(old&&sameScope(old.session.scope,scope))return old.session;
  if(retired.get(scope.actor)?.has(key(scope)))throw new Error('Retired developmental scope');
  if(old)retire(scope.actor);
  const outcome=createGeneralSpecificPredictor(scope.actor,scope.session,scope.epoch,labels,attestOutcome);
  let bodyMemory=null,body=null,lifetime=null,proof=null,intention=null,closed=false;
  const makeBodyMemory=attestBody=>{
   if(closed||bodyMemory)throw new Error('Body memory already provisioned or closed');
   bodyMemory=createBodyChainMemory(scope.actor,scope.session,scope.epoch,attestBody);return bodyMemory;
  };
  function close(){
   if(closed)return;closed=true;intention=null;
   // Dispose every independent module even if a host module throws.
   let failure=null;for(const port of [lifetime,body,proof,bodyMemory,outcome])if(hasClose(port))try{port.close();}catch(e){failure??=e;}
   if(failure)throw failure;
  }
  try{
   proof=createProofPort(scope);
   lifetime=createLifetimePort(scope,outcome);
   body=createBodyPort(scope,makeBodyMemory);
   if(!hasClose(proof)||!hasClose(lifetime)||!hasClose(body)||!bodyMemory)throw new TypeError('Host must provision scoped closable modules and exactly one body memory');
  }catch(e){try{close()}catch{}throw e;}
  const session=Object.freeze({scope,outcome,lifetime,body,proof,
   getIntention:()=>!closed&&intention?structuredClone(intention):null,
   setIntention(value){if(closed||!sameScope(scope,value))return false;intention=structuredClone(value);return true;},
   clearIntention(){intention=null;}});
  individuals.set(scope.actor,{session,close});return session;
 }
 function dispose(){if(disposed)return;disposed=true;let error=null;for(const actor of [...individuals.keys()])try{retire(actor)}catch(e){error??=e;}retired.clear();if(error)throw error;}
 return Object.freeze({open,get:actor=>individuals.get(actor)?.session??null,retire,dispose,choose:arbitrateGenome});
}
