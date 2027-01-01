import fs from 'node:fs';import a from 'node:assert/strict';import {createMotionContinuity} from './motion-continuity.mjs';import {cue} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),panel=read('habitat-panel.json'),ids=new Set(read('habitat-animal-identities.json').map(x=>x.id)),out={checks:0,sites:[]},key=x=>JSON.stringify(x);
function summarize(rs){return {n:rs.length,meanSquaredError:rs.length?Object.fromEntries(['still','velocity','mix'].map(k=>[k,rs.reduce((s,r)=>s+r.errors[k],0)/rs.length])):null,learnedWeightCount:rs.filter(r=>r.history>0).length};}
for(let i=0;i<panel.length;i++){
 const path='fresh/habitat-admission-withheld-'+i+'.json';if(!fs.existsSync(path)){out.sites.push({i,status:'pending'});continue;}
 const j=read(path),models=new Map(),forecasts=[];
 for(const m of j.menus){
  const v=m.view,k=key([v.actor,v.epoch,v.scene]);if(!models.has(k))models.set(k,createMotionContinuity({actor:v.actor,epoch:v.epoch,scene:v.scene}));
  const model=models.get(k),rs=model.frame({actor:v.actor,epoch:v.epoch,scene:v.scene,at:m.at,objects:v.objects.filter(o=>cue(o)).map(o=>({id:o.id,cue:cue(o),motion:o.motion,position:o.position,held:v.inventory.includes(o.id)}))});
  if(rs)for(const r of rs){a(r.prior[0].at<r.prior[1].at&&r.prior[1].at<r.at);a(r.weight>=0&&r.weight<=1);out.checks+=2;forecasts.push({...r,actor:v.actor,epoch:v.epoch,t:m.t});}
 }
 const moving=forecasts.filter(r=>r.priorMotion!=='still'||r.motion!=='still'||Math.hypot(r.prior[1].position.x-r.prior[0].position.x,r.prior[1].position.y-r.prior[0].position.y)>1e-9);
 const animal=forecasts.filter(r=>ids.has(r.id)),movingAnimal=moving.filter(r=>ids.has(r.id));
 out.sites.push({i,status:'observed',all:summarize(forecasts),moving:summarize(moving),initialAnimal:summarize(animal),movingAnimal:summarize(movingAnimal),examples:movingAnimal.slice(0,8)});
 for(const model of models.values())model.close();
}
fs.writeFileSync('habitat-motion-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,sites:out.sites.map(s=>({...s,examples:s.examples?.length}))},null,2));
