// Inherited construction of a bounded private stream for each configured
// sensory dimension and observation horizon, retained within a scene and
// closed on individual retirement. Learned records never enter the genome.
import {createOwnTimedExpertWindow,TIMED_EXPERT_WINDOW_RULES} from './own-timed-expert-window.mjs';
import {createScenePortRegistryFactory} from './scene-port-registry.mjs';
export const TIMED_EXPERT_ASSEMBLY_RULES=Object.freeze({maxStreams:128});
const str=x=>typeof x==='string'&&x.length>0&&x.length<=512;
export function createTimedExpertModule(streams,ports,{sceneLimit}={}){
 if(!Array.isArray(streams)||!streams.length||streams.length>TIMED_EXPERT_ASSEMBLY_RULES.maxStreams||typeof ports!=='function')throw new TypeError('invalid timed sensory streams');
 const configs=new Map();
 for(const r of streams){
  if(!r||!str(r.channel)||!Number.isSafeInteger(r.horizonTicks)||r.horizonTicks<=0||!Array.isArray(r.names)||r.names.length<2||r.names.length>TIMED_EXPERT_WINDOW_RULES.maxExperts||!r.names.every(str)||new Set(r.names).size!==r.names.length)throw new TypeError('invalid timed stream');
  const key=JSON.stringify([r.channel,r.horizonTicks]);if(configs.has(key))throw new TypeError('duplicate timed stream');
  configs.set(key,Object.freeze({channel:r.channel,horizonTicks:r.horizonTicks,names:Object.freeze([...r.names])}));
 }
 const open=createScenePortRegistryFactory(scope=>{
  const opened=new Map();let closed=false;
  return Object.freeze({
   get(channel,horizonTicks){
    if(closed)return null;const key=JSON.stringify([channel,horizonTicks]),config=configs.get(key);if(!config)return null;
    if(!opened.has(key))opened.set(key,createOwnTimedExpertWindow(scope,config.horizonTicks,config.names,ports(scope,config)));
    return opened.get(key);
   },
   stats:()=>({opened:opened.size,closed}),
   close(){if(closed)return;closed=true;for(const port of opened.values())port.close();opened.clear();}
  });
 },sceneLimit===undefined?{}:{sceneLimit});
 return Object.freeze({id:'timedExpert',requires:Object.freeze([]),create:({scope})=>open(scope)});
}
