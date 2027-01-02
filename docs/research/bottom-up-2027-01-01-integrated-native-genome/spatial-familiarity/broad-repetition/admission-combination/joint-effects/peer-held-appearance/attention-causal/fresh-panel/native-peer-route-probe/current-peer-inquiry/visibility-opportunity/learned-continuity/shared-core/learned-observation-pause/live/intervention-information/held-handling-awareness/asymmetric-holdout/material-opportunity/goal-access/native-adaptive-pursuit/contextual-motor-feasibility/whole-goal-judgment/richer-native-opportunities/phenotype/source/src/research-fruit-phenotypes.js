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
// Additional opt-in sensory/material diversity; current individual receives
// only the ordinary visible description and later physical consequences.
// Different phenotypic water contents are conserved by existing ecology.
const richProfiles=Object.freeze({
 apple:Object.freeze([...profiles.apple,
  Object.freeze({name:'a4',shape:'small pear-shaped',color:'light russet',texture:'slightly rough skin',waterFactor:.55}),
  Object.freeze({name:'a5',shape:'long oval',color:'striped red and yellow',texture:'wax-like smooth skin',waterFactor:.72}),
  Object.freeze({name:'a6',shape:'flattened lobed round',color:'dull olive green',texture:'lightly ridged skin',waterFactor:.88}),
  Object.freeze({name:'a7',shape:'small round',color:'cream with pink flecks',texture:'fine matte skin',waterFactor:.95})
 ]),
 berry:Object.freeze([...profiles.berry,
  Object.freeze({name:'b4',shape:'large irregular clusters',color:'pale amber',texture:'soft waxy skin',waterFactor:.55}),
  Object.freeze({name:'b5',shape:'small paired ovals',color:'dark violet',texture:'slightly wrinkled skin',waterFactor:.72}),
  Object.freeze({name:'b6',shape:'tiny elongated clusters',color:'cream yellow',texture:'fine dimpled skin',waterFactor:.88}),
  Object.freeze({name:'b7',shape:'round individual beads',color:'deep orange-red',texture:'smooth firm skin',waterFactor:.95})
 ])
});
const enabled=new WeakMap(),plantVariants=new WeakMap(),materialVariants=new WeakMap();
const typeOf=p=>p?.kind==='apple_tree'?'apple':p?.kind==='bramble'?'berry':null;
export const RESEARCH_FRUIT_PHENOTYPE_RULES=Object.freeze({version:1,familiesPerType:4,modeNames:Object.freeze(['appearance','physical','physical-rich']),waterFactors:Object.freeze([1,.8,.65,.9]),richFamiliesPerType:8,richWaterFactors:Object.freeze([1,.8,.65,.9,.55,.72,.88,.95])});
function mix(seed,id){
 let n=(seed>>>0)^0x91eaed51;for(let i=0;i<id.length;i++){n=Math.imul(n^id.charCodeAt(i),0x01000193)>>>0;}
 n^=n>>>16;n=Math.imul(n,0x7feb352d)>>>0;n^=n>>>15;n=Math.imul(n,0x846ca68b)>>>0;n^=n>>>16;return n>>>0;
}
export function researchFruitFamily(seed,plant,mode='physical'){
 const type=typeOf(plant);if(!type||!Number.isSafeInteger(seed)||typeof plant.id!=='string')return null;
 const pool=mode==='physical-rich'?richProfiles[type]:profiles[type];return pool[mix(seed,plant.id)%pool.length];
}
function get(e,p){
 const s=enabled.get(e),type=typeOf(p);if(!s||!type||!p)return null;
 const old=plantVariants.get(p);if(old?.environment===e)return old;
 const profile=researchFruitFamily(e.seed,p,s.mode);if(!profile)return null;
 const v={environment:e,type,profile,waterFactor:s.mode==='physical'||s.mode==='physical-rich'?profile.waterFactor:1};plantVariants.set(p,v);return v;
}
export function enableResearchFruitPhenotypes(e,mode){
 if(!e||e.ozarkEcologyVersion!==1||!Number.isSafeInteger(e.seed)||e.elapsed!==0||e.pending!==0||!Array.isArray(e.plants)||!Array.isArray(e.materials)||!RESEARCH_FRUIT_PHENOTYPE_RULES.modeNames.includes(mode)||enabled.has(e))throw new Error('research phenotype requires fresh unmodified Ozark life');
 enabled.set(e,{mode,created:[],grown:[],directBites:[],logged:new Set()});
 for(const p of e.plants)get(e,p);
}
export function researchFruitWater(e,p,base){
 const v=get(e,p);return v?base*v.waterFactor:base;
}
export function researchPlantFruitDetails(p){
 const v=plantVariants.get(p);if(!v||!p.quantity)return null;
 const k=v.profile;if(k.name==='a0'||k.name==='b0')return null;
 return k.shape+' '+k.color+' growths';
}
export function registerResearchFruit(e,p,m,origin){
 const v=get(e,p);if(!v||!m)return m;
 const s=enabled.get(e),def=MATERIALS[v.type];
 if(!s||m.kind!=='material'||m.materialType!==v.type||!['detach','fall'].includes(origin)||!(Number.isFinite(m.waterMl)&&Math.abs(m.waterMl-def.waterMl*v.waterFactor)<1e-8&&m.massGrams===def.massGrams&&m.energyKcal===def.energyKcal&&m.digestHours===def.digestHours)||s.logged.has(m.id))throw new Error('invalid physical research fruit creation');
 materialVariants.set(m,{environment:e,profile:v.profile});
 s.logged.add(m.id);s.created.push({at:e.elapsed,parent:p.id,id:m.id,origin,type:v.type,family:v.profile.name,shape:v.profile.shape,color:v.profile.color,texture:v.profile.texture,baseWaterMl:def.waterMl,waterMl:m.waterMl,massGrams:m.massGrams,energyKcal:m.energyKcal,heldBy:m.heldBy});
 return m;
}
export function researchFruitAppearance(m){
 const v=materialVariants.get(m);if(!v)return null;const s=enabled.get(v.environment);if(!s)return null;
 const p=v.profile;return {shape:p.shape,color:p.color,texture:p.texture,smell:m.spoiled?'sharp and unpleasant':MATERIALS[m.materialType].smell};
}
export function noteResearchFruitGrowth(e,p,count,waterMl){
 const v=get(e,p);if(!v)return;
 if(!Number.isSafeInteger(count)||count<=0||Math.abs(waterMl-count*MATERIALS[v.type].waterMl*v.waterFactor)>1e-7)throw new Error('invalid phenotype water uptake');
 enabled.get(e).grown.push({at:e.elapsed,parent:p.id,family:v.profile.name,count,waterMl});
}
export function noteResearchFruitBite(e,p,waterMl){
 const v=get(e,p);if(!v)return;
 if(Math.abs(waterMl-MATERIALS[v.type].waterMl*v.waterFactor)>1e-7)throw new Error('invalid direct fruit water');
 enabled.get(e).directBites.push({at:e.elapsed,parent:p.id,family:v.profile.name,waterMl});
}
export function researchFruitReport(e){
 const s=enabled.get(e);if(!s)return {mode:'ordinary',created:[],grown:[],directBites:[],families:[]};
 return {mode:s.mode,created:structuredClone(s.created),grown:structuredClone(s.grown),directBites:structuredClone(s.directBites),families:e.plants.filter(p=>typeOf(p)).map(p=>({parent:p.id,type:typeOf(p),family:get(e,p).profile.name,position:{...p.position},waterFactor:get(e,p).waterFactor}))};
}

export function researchFruitPhenotypesEnabled(e){return !!e&&enabled.has(e);}
