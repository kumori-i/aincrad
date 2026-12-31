// Declarative experimental extension of the inherited individual lifecycle.
// Factories are trusted host adapters. They receive scoped dependencies and
// a read-only view of the individual's single own outcome predictor.
import {createDevelopmentalGenome} from './developmental-genome.mjs';
const reserved=new Set(['close','extensions','constructor','prototype','__proto__']);
const id=x=>typeof x==='string'&&/^[a-z][a-zA-Z0-9]*$/.test(x)&&!reserved.has(x);
function orderDefinitions(definitions){
 if(!Array.isArray(definitions))throw new TypeError('module definitions must be an array');
 const map=new Map();
 for(const d of definitions){
  if(!d||!id(d.id)||map.has(d.id)||typeof d.create!=='function'||!Array.isArray(d.requires)||d.requires.some(x=>!id(x))||new Set(d.requires).size!==d.requires.length)throw new TypeError('invalid or duplicate module definition');
  map.set(d.id,Object.freeze({id:d.id,requires:Object.freeze([...d.requires]),create:d.create}));
 }
 for(const d of map.values())for(const x of d.requires)if(!map.has(x))throw new Error('unknown module dependency: '+x);
 const visiting=new Set(),done=new Set(),order=[];
 function visit(x){if(done.has(x))return;if(visiting.has(x))throw new Error('cyclic module dependencies');visiting.add(x);const d=map.get(x);for(const y of d.requires)visit(y);visiting.delete(x);done.add(x);order.push(d);}
 for(const x of map.keys())visit(x);return Object.freeze(order);
}
function closeAll(ports){
 let error=null;for(const p of [...ports].reverse())try{p.close()}catch(e){error??=e;}if(error)throw error;
}
export function createModularDevelopmentalGenome(options,{modules=[]}={}){
 if(typeof options?.createLifetimePort!=='function')throw new TypeError('missing base lifetime port');
 const ordered=orderDefinitions(modules),createBase=options.createLifetimePort,issued=new WeakSet();
 return createDevelopmentalGenome({...options,createLifetimePort(scope,outcome){
  const base=createBase(scope,outcome);if(!base||typeof base.close!=='function')throw new TypeError('missing closable base lifetime');
  const ports=new Map(),scopeCopy=Object.freeze({actor:scope.actor,session:scope.session,epoch:scope.epoch});
  const own=Object.freeze({predict:q=>outcome.predict(q),inspect:()=>outcome.inspect()});
  try{
   if('extensions' in base)throw new Error('reserved lifetime property');
   for(const d of ordered){
    if(d.id in base)throw new Error('lifetime property collision: '+d.id);
    const dependencies=Object.freeze(Object.fromEntries(d.requires.map(k=>[k,ports.get(k)])));
    const port=d.create(Object.freeze({scope:scopeCopy,dependencies,outcome:own}));
    if(!port||(typeof port!=='object'&&typeof port!=='function')||typeof port.close!=='function')throw new TypeError('module requires closable private port: '+d.id);
    if(port===base||issued.has(port))throw new Error('module reused a private instance: '+d.id);
    issued.add(port);ports.set(d.id,port);
   }
  }catch(e){try{closeAll(ports.values())}catch{}try{base.close()}catch{}throw e;}
  let closed=false;
  return Object.freeze({...base,...Object.fromEntries(ports),extensions:Object.freeze({ids:()=>closed?[]:[...ports.keys()],get:k=>closed?null:ports.get(k)??null}),close(){if(closed)return;closed=true;try{closeAll(ports.values());}finally{ports.clear();base.close();}}});
 }});
}
