// Opt-in research host only. Real existing plants express repeated fruit
// phenotypes before any individual history, conditional on world seed and
// plant identity. No edible label or value leaves the physical engine.
// No new serialized fields; enabled fresh simulations must not be saved
// as ordinary worlds because runtime-only appearance state is not persisted.
// Disabled default behavior unchanged.
import {ECOLOGY_MATERIALS as MATERIALS} from './ecology-config.js';
const profiles=Object.freeze({
 apple:Object.freeze([
  Object.freeze({name:'a0',shape:'round',color:'red-green',texture:'smooth',waterFactor:1}),
  Object.freeze({name:'a1',shape:'slightly flattened round',color:'golden yellow',texture:'smooth',waterFactor:.80}),
  Object.freeze({name:'a2',shape:'oval',color:'dark red',texture:'finely dimpled',waterFactor:.65}),
  Object.freeze({name:'a3',shape:'ribbed round',color:'pale green',texture:'fine matte skin',waterFactor:.90})
 ]),
 berry:Object.freeze([
  Object.freeze({name:'b0',shape:'small round clusters',color:'purple',texture:'soft',waterFactor:1}),
  Object.freeze({name:'b1',shape:'small elongated clusters',color:'red',texture:'soft',waterFactor:.80}),
  Object.freeze({name:'b2',shape:'tiny round clusters',color:'blue-black',texture:'firm skin',waterFactor:.65}),
  Object.freeze({name:'b3',shape:'small oval clusters',color:'orange',texture:'fine matte skin',waterFactor:.90})
 ])
});
const enabled=new WeakMap(),plantVariants=new WeakMap(),materialVariants=new WeakMap();
const typeOf=p=>p?.kind==='apple_tree'?'apple':p?.kind==='bramble'?'berry':null;
export const RESEARCH_FRUIT_PHENOTYPE_RULES=Object.freeze({version:1,familiesPerType:4,modeNames:Object.freeze(['appearance','physical','cohort-appearance','cohort-physical']),waterFactors:Object.freeze([1,.8,.65,.9])});
function mix(seed,id){
 let n=(seed>>>0)^0x91eaed51;for(let i=0;i<id.length;i++){n=Math.imul(n^id.charCodeAt(i),0x01000193)>>>0;}
 n^=n>>>16;n=Math.imul(n,0x7feb352d)>>>0;n^=n>>>15;n=Math.imul(n,0x846ca68b)>>>0;n^=n>>>16;return n>>>0;
}
export function researchFruitFamily(seed,plant){
 const type=typeOf(plant);if(!type||!Number.isSafeInteger(seed)||typeof plant.id!=='string')return null;
 return profiles[type][mix(seed,plant.id)%profiles[type].length];
}
function get(e,p){
 const s=enabled.get(e),type=typeOf(p);if(!s||!type||!p)return null;
 const old=plantVariants.get(p);if(old?.environment===e)return old;
 const profile=researchFruitFamily(e.seed,p);if(!profile)return null;
 const cohort=s.mode.startsWith('cohort-'),physical=s.mode==='physical'||s.mode==='cohort-physical',familyIndex=profiles[type].indexOf(profile);
 if(cohort&&(!Number.isSafeInteger(p.quantity)||p.quantity<0))throw Error('invalid initial fruit cohort stock');
 const v={environment:e,type,profile,physical,waterFactor:physical?profile.waterFactor:1,cohort,familyIndex,nextSerial:cohort?p.quantity:0,queue:cohort?Array.from({length:p.quantity},(_,serial)=>serial):null};plantVariants.set(p,v);return v;
}
export function enableResearchFruitPhenotypes(e,mode){
 if(!e||e.ozarkEcologyVersion!==1||!Number.isSafeInteger(e.seed)||e.elapsed!==0||e.pending!==0||!Array.isArray(e.plants)||!Array.isArray(e.materials)||!RESEARCH_FRUIT_PHENOTYPE_RULES.modeNames.includes(mode)||enabled.has(e))throw new Error('research phenotype requires fresh unmodified Ozark life');
 enabled.set(e,{mode,created:[],grown:[],directBites:[],retired:[],logged:new Set()});
 for(const p of e.plants)get(e,p);
}
export function researchFruitSerialFamily(seed,plant,serial){const p=researchFruitFamily(seed,plant),type=typeOf(plant);if(!p||!Number.isSafeInteger(serial)||serial<0)return null;return profiles[type][(profiles[type].indexOf(p)+serial)%profiles[type].length];}
function profileAt(v,serial){return v.cohort?profiles[v.type][(v.familyIndex+serial)%profiles[v.type].length]:v.profile;}
function waterAt(v,serial,base){return v.physical?base*profileAt(v,serial).waterFactor:base;}
function stockCheck(v,p){if(v.cohort&&(!Number.isSafeInteger(p.quantity)||v.queue.length!==p.quantity))throw Error('research fruit cohort stock mismatch');}
export function researchFruitWater(e,p,base){
 const v=get(e,p);if(!v)return base;
 if(v.cohort){stockCheck(v,p);return v.queue.length?waterAt(v,v.queue[0],base):base;}
 return base*v.waterFactor;
}
export function prepareResearchFruit(e,p){
 const v=get(e,p);if(!v)return null;
 stockCheck(v,p);if(!Number.isSafeInteger(p.quantity)||p.quantity<=0)throw Error('empty attached fruit stock');
 const serial=v.cohort?v.queue[0]:null,profile=profileAt(v,serial),base=MATERIALS[v.type].waterMl;
 return {environment:e,parent:p.id,type:v.type,serial,profile,waterMl:waterAt(v,serial,base),before:p.quantity};
}
function retire(e,p,prepared){
 const v=get(e,p);if(!v)return null;
 if(!prepared||prepared.environment!==e||prepared.parent!==p.id||prepared.type!==v.type||prepared.before!==p.quantity+1)throw Error('research ripe fruit stock not consumed exactly once');
 if(v.cohort){if(v.queue[0]!==prepared.serial||v.queue.length!==prepared.before)throw Error('cohort FIFO stock changed');v.queue.shift();stockCheck(v,p);}
 return {v,profile:prepared.profile,serial:prepared.serial,water:prepared.waterMl};
}
export function researchPlantFruitDetails(p){
 const v=plantVariants.get(p);if(!v||!p.quantity)return null;
 if(v.cohort){stockCheck(v,p);const forms=[...new Set(v.queue.map(i=>profileAt(v,i)).map(k=>k.shape+' '+k.color))];return forms.join(', ')+' growths';}
 const k=v.profile;if(k.name==='a0'||k.name==='b0')return null;return k.shape+' '+k.color+' growths';
}
export function registerResearchFruit(e,p,m,origin,prepared){
 const x=retire(e,p,prepared);if(!x)return m;const {v,profile,serial,water}=x,s=enabled.get(e),def=MATERIALS[v.type];
 if(!['detach','fall'].includes(origin))throw Error('invalid research fruit creation origin');
 if(!m){s.discarded??=[];s.discarded.push({at:e.elapsed,parent:p.id,serial,family:profile.name,origin,waterMl:water});return m;}
 if(m.kind!=='material'||m.materialType!==v.type||!(Number.isFinite(m.waterMl)&&Math.abs(m.waterMl-water)<1e-8&&m.massGrams===def.massGrams&&m.energyKcal===def.energyKcal&&m.digestHours===def.digestHours)||s.logged.has(m.id))throw Error('invalid physical research fruit creation');
 materialVariants.set(m,{environment:e,profile});s.logged.add(m.id);
 s.created.push({at:e.elapsed,parent:p.id,id:m.id,origin,type:v.type,family:profile.name,serial,shape:profile.shape,color:profile.color,texture:profile.texture,baseWaterMl:def.waterMl,waterMl:m.waterMl,massGrams:m.massGrams,energyKcal:m.energyKcal,heldBy:m.heldBy});return m;
}
export function researchFruitAppearance(m){
 const v=materialVariants.get(m);if(!v||!enabled.has(v.environment))return null;
 const p=v.profile;return {shape:p.shape,color:p.color,texture:p.texture,smell:m.spoiled?'sharp and unpleasant':MATERIALS[m.materialType].smell};
}
export function planResearchFruitGrowth(e,p,maxCount,soilWater){
 const v=get(e,p);if(!v?.cohort)return null;stockCheck(v,p);
 if(!Number.isSafeInteger(maxCount)||maxCount<0||!Number.isFinite(soilWater)||soilWater<0)throw Error('invalid cohort growth admission');
 const serials=[];let waterMl=0,base=MATERIALS[v.type].waterMl;
 for(let n=0;n<maxCount;n++){const serial=v.nextSerial+n,water=waterAt(v,serial,base);if(waterMl+water>soilWater)break;serials.push(serial);waterMl+=water;}
 return {count:serials.length,waterMl,serials};
}
export function noteResearchFruitGrowth(e,p,count,waterMl,plan){
 const v=get(e,p);if(!v)return;stockCheck(v,p);if(!Number.isSafeInteger(count)||count<=0)throw Error('invalid fruit growth');
 const base=MATERIALS[v.type].waterMl;
 if(v.cohort){
  if(!plan||plan.count!==count||plan.serials.some((n,i)=>n!==v.nextSerial+i)||Math.abs(waterMl-plan.serials.reduce((n,i)=>n+waterAt(v,i,base),0))>1e-7)throw Error('invalid cohort water admission');
  v.queue.push(...plan.serials);v.nextSerial+=count;
 }else if(Math.abs(waterMl-count*base*v.waterFactor)>1e-7)throw Error('invalid phenotype water uptake');
 enabled.get(e).grown.push({at:e.elapsed,parent:p.id,family:v.cohort?null:v.profile.name,count,waterMl,...(v.cohort?{serials:[...plan.serials],families:plan.serials.map(i=>profileAt(v,i).name)}:{})});
}
export function noteResearchFruitBite(e,p,waterMl,prepared){
 const x=retire(e,p,prepared);if(!x)return;
 if(Math.abs(waterMl-x.water)>1e-7)throw Error('invalid direct fruit water');
 enabled.get(e).directBites.push({at:e.elapsed,parent:p.id,family:x.profile.name,serial:x.serial,waterMl});
}
export function noteResearchFruitPlantRetirement(e,p){const v=get(e,p);if(!v||!v.cohort)return;stockCheck(v,p);enabled.get(e).retired.push({at:e.elapsed,parent:p.id,type:v.type,serials:[...v.queue],waterMl:v.queue.reduce((z,i)=>z+waterAt(v,i,MATERIALS[v.type].waterMl),0)});}
export function researchFruitReport(e){
 const s=enabled.get(e);if(!s)return {mode:'ordinary',created:[],grown:[],directBites:[],families:[]};
 return {mode:s.mode,created:structuredClone(s.created),grown:structuredClone(s.grown),directBites:structuredClone(s.directBites),discarded:structuredClone(s.discarded??[]),retired:structuredClone(s.retired),families:e.plants.filter(p=>typeOf(p)).map(p=>{const v=get(e,p);stockCheck(v,p);return {parent:p.id,type:v.type,family:v.profile.name,position:{...p.position},waterFactor:v.waterFactor,...(v.cohort?{remaining:[...v.queue],nextSerial:v.nextSerial,families:v.queue.map(i=>profileAt(v,i).name)}:{})};})};
}
export function researchFruitPhenotypesEnabled(e){return !!e&&enabled.has(e);}
