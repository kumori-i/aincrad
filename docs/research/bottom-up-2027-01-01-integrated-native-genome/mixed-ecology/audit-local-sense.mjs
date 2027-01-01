import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createMotionContinuity} from './motion-continuity.mjs';import {cue} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=x=>JSON.stringify(x);
const j=read('fresh/habitat-local-sense-0.json'),s=read('fresh/habitat-admission-withheld-0.json'),animalIDs=new Set(read('habitat-animal-identities.json').map(x=>x.id));let checks=0;
a.deepEqual(Object.keys(j).filter(k=>k!=='localFrames').sort(),Object.keys(s).sort());checks++;
const hashes={};
for(const f of Object.keys(s).filter(x=>x!=='final')){a.deepEqual(j[f],s[f],f);hashes[f]=hash(s[f]);checks++;}
const norm=z=>structuredClone(z).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n;});a.deepEqual(norm(j.final),norm(s.final));checks++;hashes.final=hash(norm(s.final));
function summarize(rs){return {n:rs.length,meanSquaredError:rs.length?Object.fromEntries(['still','velocity','mix'].map(k=>[k,rs.reduce((s,r)=>s+r.errors[k],0)/rs.length])):null,learnedWeightCount:rs.filter(r=>r.history>0).length};}
const rates={},moving=r=>r.priorMotion!=='still'||r.motion!=='still'||Math.hypot(r.prior[1].position.x-r.prior[0].position.x,r.prior[1].position.y-r.prior[0].position.y)>1e-9;
for(const step of [15,60,120]){
 const m=new Map(),forecasts=[];let animalSight=0,animalObjects=0;
 for(const f of j.localFrames){
  if(f.t%step!==0)continue;const k=key([f.actor,f.epoch,f.scene]);if(!m.has(k))m.set(k,createMotionContinuity({actor:f.actor,epoch:f.epoch,scene:f.scene}));
  const animals=f.objects.filter(o=>animalIDs.has(o.id));if(animals.length)animalSight++;animalObjects+=animals.length;
  const rs=m.get(k).frame({actor:f.actor,epoch:f.epoch,scene:f.scene,at:f.at,objects:f.objects.filter(o=>cue(o)).map(o=>({id:o.id,cue:cue(o),motion:o.motion,position:o.position,held:f.inventory.includes(o.id)}))});
  if(rs)for(const r of rs){a(r.prior[0].at<r.prior[1].at&&r.prior[1].at<r.at);checks++;forecasts.push({...r,actor:f.actor,epoch:f.epoch,t:f.t});}
 }
 rates[step]={animalSight,animalObjects,all:summarize(forecasts),moving:summarize(forecasts.filter(moving)),animal:summarize(forecasts.filter(r=>animalIDs.has(r.id))),movingAnimal:summarize(forecasts.filter(r=>animalIDs.has(r.id)&&moving(r))),map:new Map(forecasts.map(r=>[key([r.actor,r.epoch,r.id,r.t]),r]))};
 for(const p of m.values())p.close();
}
const common=[...rates[120].map.keys()].filter(k=>rates[60].map.has(k)&&rates[15].map.has(k));
const commonMoving=common.filter(k=>[15,60,120].some(r=>moving(rates[r].map.get(k))));
const result={checks,fields:Object.keys(hashes).length,behaviorHash:hash(hashes),localFrames:j.localFrames.length,commonForecasts:common.length,commonMoving:commonMoving.length,commonMovingAnimal:commonMoving.filter(k=>animalIDs.has(rates[120].map.get(k).id)).length,rates:{}};
for(const [step,r] of Object.entries(rates)){const {map,...counts}=r;result.rates[step]={...counts,common:summarize(common.map(k=>map.get(k))),commonMoving:summarize(commonMoving.map(k=>map.get(k))),commonAnimal:summarize(common.filter(k=>animalIDs.has(map.get(k).id)).map(k=>map.get(k)))};}
fs.writeFileSync('local-sense-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
