import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createAdaptiveCadence} from './adaptive-cadence.mjs';import {createMotionContinuity} from './motion-continuity.mjs';import {cue} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),key=x=>JSON.stringify(x),ids=new Set(read('habitat-animal-identities.json').map(x=>x.id)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const moving=r=>r.priorMotion!=='still'||r.motion!=='still'||Math.hypot(r.prior[1].position.x-r.prior[0].position.x,r.prior[1].position.y-r.prior[0].position.y)>1e-9;
const summarize=rs=>({n:rs.length,errors:rs.length?Object.fromEntries(['still','velocity','mix'].map(k=>[k,rs.reduce((s,r)=>s+r.errors[k],0)/rs.length])):null});
const out={checks:0,sites:[]};
for(let i=0;i<2;i++){
 const path='fresh/habitat-local-sense-'+i+'.json';if(!fs.existsSync(path)){out.sites.push({i,status:'pending'});continue;}
 const j=read(path),s=read('fresh/habitat-admission-withheld-'+i+'.json'),hashes={};
 a.deepEqual(Object.keys(j).filter(k=>k!=='localFrames').sort(),Object.keys(s).sort());out.checks++;
 for(const f of Object.keys(s).filter(k=>k!=='final')){a.deepEqual(j[f],s[f],f);hashes[f]=hash(s[f]);out.checks++;}
 const norm=z=>structuredClone(z).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n;});a.deepEqual(norm(j.final),norm(s.final));out.checks++;hashes.final=hash(norm(s.final));
 const rates={};
 for(const method of ['fast','base','adaptive']){
  const models=new Map(),schedulers=new Map(),rs=[],counts={samples:0,animalVisible:0,fastSamples:0};
  for(const f of j.localFrames){
   const k=key([f.actor,f.epoch,f.scene]),sc={actor:f.actor,epoch:f.epoch,scene:f.scene};
   if(method==='base'&&f.t%60!==0)continue;
   if(method==='adaptive'){
    if(!schedulers.has(k))schedulers.set(k,createAdaptiveCadence(sc));if(!schedulers.get(k).due(f.t))continue;
   }
   const view={...sc,t:f.t,at:f.at,objects:f.objects.filter(o=>cue(o)).map(o=>({id:o.id,cue:cue(o),motion:o.motion,position:o.position,held:f.inventory.includes(o.id)}))};
   if(method==='adaptive'){const g=schedulers.get(k).observe(view);a(g);out.checks++;if(g.cadence===15)counts.fastSamples++;}
   if(!models.has(k))models.set(k,createMotionContinuity(sc));const z=models.get(k).frame(view);
   counts.samples++;if(view.objects.some(o=>ids.has(o.id)))counts.animalVisible++;
   if(z)for(const p of z)rs.push({...p,actor:f.actor,epoch:f.epoch,t:f.t});
  }
  rates[method]={counts,all:summarize(rs),movingAnimal:summarize(rs.filter(r=>ids.has(r.id)&&moving(r))),map:new Map(rs.map(r=>[key([r.actor,r.epoch,r.id,r.t]),r]))};
  for(const m of models.values())m.close();for(const m of schedulers.values())m.close();
 }
 const common=[...rates.adaptive.map.keys()].filter(k=>rates.fast.map.has(k)&&rates.base.map.has(k));
 const commonMoving=common.filter(k=>ids.has(rates.adaptive.map.get(k).id)&&['fast','base','adaptive'].some(m=>moving(rates[m].map.get(k))));
 const site={i,status:'observed',fields:Object.keys(hashes).length,behaviorHash:hash(hashes),common:common.length,commonMovingAnimal:commonMoving.length,rates:{}};
 for(const [method,r] of Object.entries(rates)){const {map,...rest}=r;site.rates[method]={...rest,commonMovingAnimal:summarize(commonMoving.map(k=>map.get(k)))};}
 out.sites.push(site);
}
fs.writeFileSync('adaptive-sense-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
