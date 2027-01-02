// A developmental module may express a private state for more than one
// locally attested scene/body context. The inherited factory owns scene
// construction, bounded retention and disposal, never a shared learned
// state. Scope must match the actual individual and epoch.
const valid=s=>s&&typeof s.actor==='string'&&s.actor.length>0&&typeof s.session==='string'&&s.session.length>0&&Number.isSafeInteger(s.epoch)&&s.epoch>=0;
const same=(s,x)=>valid(x)&&s.actor===x.actor&&s.session===x.session&&s.epoch===x.epoch&&typeof x.scene==='string'&&x.scene.length>0&&x.scene.length<=512;
export const SCENE_PORT_REGISTRY_RULES=Object.freeze({sceneLimit:16});
export function createScenePortRegistryFactory(create,{sceneLimit=SCENE_PORT_REGISTRY_RULES.sceneLimit}={}){
 if(typeof create!=='function'||!Number.isSafeInteger(sceneLimit)||sceneLimit<1||sceneLimit>SCENE_PORT_REGISTRY_RULES.sceneLimit)throw new TypeError('invalid scene port factory');
 const issued=new WeakSet();
 return function open(raw){
  if(!valid(raw))throw new TypeError('invalid individual scope');
  const s=Object.freeze({actor:raw.actor,session:raw.session,epoch:raw.epoch}),slots=new Map();let closed=false,saturated=false;
  function get(x){
   if(closed||!same(s,x))return null;
   if(slots.has(x.scene))return slots.get(x.scene);
   if(slots.size>=sceneLimit){saturated=true;return null;}
   const sceneScope=Object.freeze({...s,scene:x.scene}),port=create(sceneScope);
   if(!port||(typeof port!=='object'&&typeof port!=='function')||typeof port.close!=='function'||issued.has(port))throw new TypeError('invalid or reused private scene port');
   issued.add(port);slots.set(x.scene,port);return port;
  }
  function peek(x){return closed||!same(s,x)?null:slots.get(x.scene)??null;}
  function inspect(fn){if(closed||typeof fn!=='function')return [];return [...slots.entries()].map(([scene,port])=>fn(port,Object.freeze({...s,scene})));}
  function close(){if(closed)return;closed=true;let failure=null;for(const p of [...slots.values()].reverse())try{p.close();}catch(e){failure??=e;}slots.clear();if(failure)throw failure;}
  return Object.freeze({get,peek,inspect,stats:()=>({sceneCount:slots.size,saturated,closed}),close});
 };
}
