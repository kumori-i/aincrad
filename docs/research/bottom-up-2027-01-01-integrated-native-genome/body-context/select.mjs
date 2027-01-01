import a from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';import {createOzarkEcology,validateOzarkEcology} from './source/src/ozark-ecology.js';import {describeEcologyObject} from './source/src/ecology.js';import {nearbyOzarkWaterSources} from './source/src/ozark-water-sources.js';import {CONFIG,NPC_RULES} from './source/src/config.js';import {cue,distance as d} from './peer-cue.mjs';
const g=createOzarkWorldGeometry(),read=p=>JSON.parse(fs.readFileSync(p)),old=read('prior-starts.json').coordinates;old.push(...read('old-habitat-panel.json').flatMap(p=>[p.mira,p.aster]),...read('seeded-panel.json').flatMap(p=>[p.mira,p.aster]),...read('repeated-panel.json').flatMap(p=>[p.mira,p.aster]));
const V=NPC_RULES.visionRadius,R=NPC_RULES.collectionRange,seeds=[74199,74200],panel=[],summaries=[],identities={};
const hash=x=>createHash('sha256').update(x).digest('hex'),dry=p=>g.classify(p.x,p.y,CONFIG.playerRadius).reason==='dry-ground'&&old.every(z=>d(p,z)>=400),see=(p,q)=>d(p,q)<=V&&g.lineOfSight(p,q),form=o=>JSON.stringify([o.appearance.shape,o.appearance.texture]);
for(const seed of seeds){
 const eco=createOzarkEcology(g,seed,0,{finiteAquatic:true}),digest=hash(JSON.stringify(eco));validateOzarkEcology(eco,g,{seed,elapsed:0,finiteAquatic:true});a.equal(hash(JSON.stringify(eco)),digest);
 const environment={ecology:eco},plants=eco.plants.map(p=>describeEcologyObject(eco,p.id)).filter(p=>p?.scene==='valley'&&p.motion==='still'&&p.count>0&&cue(p)),animals=eco.animals.map(p=>describeEcologyObject(eco,p.id)).filter(p=>p?.scene==='valley'&&p.count>0&&cue(p));identities[seed]=animals.map(o=>({id:o.id,cue:cue(o),position:o.position,motion:o.motion}));
 const candidates=[],keys=new Set(),waterCache=new Map(),localCache=new Map();let beforeRepeated=0,oneRepeated=0;
 const water=p=>{const k=JSON.stringify(p);if(!waterCache.has(k))waterCache.set(k,nearbyOzarkWaterSources(p,V,g,environment).filter(x=>x.available).map(x=>({id:x.id,x:x.x,y:x.y,distance:d(p,x)})));return waterCache.get(k);};
 const local=p=>{const k=JSON.stringify(p);if(!localCache.has(k))localCache.set(k,plants.filter(o=>see(p,o.position)));return localCache.get(k);};
 for(const p of plants){
  const x0=Math.round(p.position.x/40)*40,y0=Math.round(p.position.y/40)*40;
  for(let dx=-80;dx<=80;dx+=40)for(let dy=-80;dy<=80;dy+=40){
   const mira={x:x0+dx,y:y0+dy};if(!dry(mira)||!see(mira,p.position)||d(mira,p.position)>80)continue;
   const mv=local(mira),mg=new Map();for(const o of mv){const k=cue(o);if(!mg.has(k))mg.set(k,[]);mg.get(k).push(o);}if(new Set([...mg.values()].filter(xs=>xs.length>=2).map(xs=>form(xs[0]))).size<2)continue;
   const mw=water(mira);if(!mw.length||mw[0].distance<=R)continue;
   for(const [x,y] of [[80,0],[-80,0],[0,80],[0,-80],[80,80],[-80,80],[80,-80],[-80,-80],[120,0],[-120,0],[0,120],[0,-120]]){
    const aster={x:mira.x+x,y:mira.y+y};if(!dry(aster)||!see(aster,mira)||!see(mira,aster))continue;const aw=water(aster);if(!aw.length||aw[0].distance<=R)continue;
    const signature=JSON.stringify([mira,aster]);if(keys.has(signature))continue;keys.add(signature);beforeRepeated++;
    const av=local(aster),aIds=new Set(av.map(o=>o.id)),common=mv.filter(o=>aIds.has(o.id)),groups=new Map();for(const o of common){const k=cue(o);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o);}
    const repeated=[...groups].filter(([k,xs])=>xs.length>=2).map(([k,xs])=>({cue:k,form:form(xs[0]),sources:xs.map(o=>({id:o.id,position:o.position}))})).sort((a,b)=>a.cue.localeCompare(b.cue)),forms=[...new Set(repeated.map(x=>x.form))].sort(),unionForms=[...new Set([...mv,...av].map(form))].sort();
    if(forms.length>=1)oneRepeated++;if(forms.length<2)continue;
    candidates.push({mira,aster,ecologySeed:seed,ecologyDigest:digest,initialVisibleWater:{mira:mw[0],aster:aw[0]},repeated,forms,unionForms,sharedSources:common.length,hash:hash('2027-01-01-body-context:'+seed+':'+signature)});
   }
  }
 }
 const sorted=candidates.sort((a,b)=>b.forms.length-a.forms.length||b.repeated.length-a.repeated.length||b.sharedSources-a.sharedSources||b.unionForms.length-a.unionForms.length||a.hash.localeCompare(b.hash));
 const c=sorted.find(c=>!panel.some(p=>[p.mira,p.aster].some(x=>[c.mira,c.aster].some(y=>d(x,y)<700))));if(c)panel.push({...c,seed:76530+panel.length,communication:1450+panel.length});
 summaries.push({seed,digest,plants:plants.length,animals:animals.length,beforeRepeated,oneRepeated,qualified:candidates.length,selected:!!c});console.log(JSON.stringify(summaries.at(-1)));
}
for(const [f,v] of Object.entries({'body-context-panel.json':panel,'body-context-identities.json':identities,'body-context-selection.json':{seeds,summaries,siteCount:panel.length,panel}}))fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n');
