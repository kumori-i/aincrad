import fs from 'node:fs';import a from 'node:assert/strict';import {createVisibleLocationFamiliarity,VISIBLE_LOCATION_RULES as R} from './visible-location-familiarity.mjs';import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const key=JSON.stringify,same=(x,y)=>key(x)===key(y),scope=f=>({actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene}),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.plannedSeconds,600);eq(d.needArm,'withheld');eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.spatialQueries.length,d.spatialRoutes.length);
 const byFrame=new Map(),models=new Map(),menu=new Map(d.menus.map(x=>[key([x.view.actor,x.t]),x])),body=new Map(d.menuBodies.map(x=>[key([x.actor,x.t]),x])),counts={},inc=k=>counts[k]=(counts[k]??0)+1,distinct=new Set(),freshDistinct=new Set(),directDistinct=new Set(),candidates=[];
 const events=[...d.recessFrames.map(x=>({t:x.t,kind:'seen',x})),...d.spatialRoutes.map(x=>({t:x.t,kind:'query',x}))].sort((x,y)=>x.t-y.t||(x.kind==='query'?-1:1));
 for(const e of events){
  const x=e.x,actor=x.actor;
  if(e.kind==='seen'){
   if(!x.session)continue;const s=scope(x),k=key(s),old=models.get(actor);
   if(!old||old.k!==k){old?.m.close();models.set(actor,{k,m:createVisibleLocationFamiliarity(s)});}
   models.get(actor).m.receive(x);byFrame.set(actor,x);continue;
  }
  const m=menu.get(key([actor,x.t])),b=body.get(key([actor,x.t])),f=byFrame.get(actor);ok(m&&b&&f);eq(m.need,'understanding');eq(m.actualMatch,true);eq(m.actual,x.selected);eq(m.view.position,x.position);eq(f.t,x.frameTick);eq(f.position,x.position);eq(f.body,x.body);eq(b.body,x.body);eq(scope(f),x.scope);
  const z=models.get(actor).m.query({...x.scope,t:x.t,at:x.at,position:x.position});eq(z.authority,false);
  for(const c of x.candidates){ok(z.candidates.some(q=>same(q,c)));ok(c.lastSeenAt<x.at);eq(c.authority,false);}
  // Fresh-only host re-observation can restrict the prior actor-local
  // list. It cannot introduce an unobserved candidate or change selection.
  const ids=new Set(x.candidates.map(c=>c.id));eq(new Set(x.result.map(r=>r.id)).size,x.result.length);
  const safe=['content','peckish','hungry'].includes(x.body.hunger)&&x.body.thirst==='quenched'&&['steady','waning','low'].includes(x.body.energy)&&!['winded','exhausted'].includes(x.body.stamina)&&!['weary','exhausted'].includes(x.body.fatigue)&&!['sleepy','struggling to stay awake','groggy'].includes(x.body.sleepiness)&&['none','aching'].includes(x.body.pain)&&x.body.sleep==='awake';
  for(const r of x.result){
   ok(ids.has(r.id));const c=x.candidates.find(v=>v.id===r.id);eq(r.position,c.position);ok(dist(x.position,r.position)>DISCOVERY_RULES.reach&&dist(x.position,r.position)<=R.vision);inc('planner-queried');
   if(!r.option){eq(r.direct,false);eq(r.alreadyOffered,false);inc('no-observed-route');continue;}
   eq(r.option.type,'move');ok(point(r.option.target));eq(r.direct,dist(r.option.target,r.position)<=DISCOVERY_RULES.reach);
   const existing=m.trace.choices.some(v=>same(v.action,r.option));eq(r.alreadyOffered,existing);
   const visit=dist(r.option.target,r.position)<=R.near,identity=key([actor,x.scope.scene,r.id]);distinct.add(identity);
   if(!existing)freshDistinct.add(identity);if(visit&&!existing)directDistinct.add(identity);
   inc(existing?'already-in-native-menu':'additional-native-planner-route');if(visit)inc(existing?'existing-near-encounter-route':'additional-near-encounter-route');if(safe&&!existing)inc('body-safe-additional-route');if(visit&&safe&&!existing)inc('body-safe-additional-near-route');
   candidates.push({actor,t:x.t,at:x.at,cue:r.id,position:x.position,feature:r.position,option:r.option,endpointDistance:dist(r.option.target,r.position),sameCurrentSelection:same(x.selected,r.option),existing,visit,safe,selected:x.selected});
  }
 }
 out.push({seed:d.site.ecologySeed,seconds:d.seconds,checks,authority:false,queries:d.spatialQueries.length,counts,distinctPlannerLocations:distinct.size,distinctAdditionalLocations:freshDistinct.size,distinctAdditionalNearLocations:directDistinct.size,candidates});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,interpretation:'read-only existing observed route planner; no movement addition, ranking, admission or goal intervention',out},null,2)+'\n');
console.log(JSON.stringify(out.map(x=>({seed:x.seed,queries:x.queries,counts:x.counts,distinct:x.distinctPlannerLocations,additional:x.distinctAdditionalLocations,near:x.distinctAdditionalNearLocations}))));
