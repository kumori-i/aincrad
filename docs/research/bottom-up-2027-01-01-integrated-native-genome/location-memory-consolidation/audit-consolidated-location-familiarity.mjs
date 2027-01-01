import fs from 'node:fs';import a from 'node:assert/strict';import {createConsolidatedLocationFamiliarity as create} from './consolidated-location-familiarity.mjs';import {createVisibleLocationFamiliarity as original} from './visible-location-familiarity.mjs';
const key=JSON.stringify,same=(x,y)=>key(x)===key(y),scope=f=>({actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),shape=c=>[c.appearance.shape,c.appearance.texture,c.appearance.color];let checks=0;
const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const frames=d.locationFrames??d.recessFrames,models=new Map(),latest=new Map(),counts={},inc=k=>counts[k]=(counts[k]??0)+1,additional=[];
 for(const e of [...frames.map(x=>({t:x.t,kind:'frame',x})),...d.menus.map(x=>({t:x.t,kind:'query',x}))].sort((a,b)=>a.t-b.t||(a.kind==='query'?-1:1))){
  const x=e.x;
  if(e.kind==='frame'){
   if(!x.session)continue;const s=scope(x),k=key(s);
   if(!models.has(k))models.set(k,{s,baseline:original(s),extended:create(s),independent:new Map(),last:null});
   const slot=models.get(k);latest.set(x.actor,slot);slot.last=x;slot.baseline.receive(x);slot.extended.receive(x);
   if(!x.awake)continue;
   for(const c of x.cues){const r=slot.independent.get(c.id)??{position:c.position,appearance:shape(c),near:false,ambiguous:false};if(!same(r.position,c.position)||!same(r.appearance,shape(c)))r.ambiguous=true;if(dist(x.position,c.position)<=40)r.near=true;slot.independent.set(c.id,r);}
   continue;
  }
  const actor=x.view.actor,r=latest.get(actor);if(!r||r.s.epoch!==x.view.epoch||r.s.scene!==x.view.scene||!x.actualMatch||x.need!=='understanding')continue;
  const q={...r.s,t:x.t,at:x.at,position:x.view.position};
  const a0=r.baseline.query(q),b=r.extended.query(q);eq(a0.authority,false);eq(b.authority,false);
  if(!r.baseline.stats().saturated){eq(a0,b);inc('pre-limit-exact');}
  else if(b.candidates.length){inc('new-post-limit-menu');additional.push({actor,t:x.t,at:x.at,count:b.candidates.length,ids:b.candidates.map(c=>c.id)});}
  for(const c of b.candidates){const z=r.independent.get(c.id);ok(z&&!z.near&&!z.ambiguous);ok(r.last.cues.some(q=>q.id===c.id&&same(q.position,c.position)));inc('checked-current-candidate');}
 }
 out.push({seed:d.site.ecologySeed,arm:d.noveltyArm,broad:!!d.locationFrames,counts,additional,scopes:[...models].map(([k,s])=>({scope:k,actualIndividualObservedIdentities:s.independent.size,baseline:s.baseline.stats(),consolidated:s.extended.stats()}))});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,interpretation:'bounded detail/retired-identity filter replay on actual own local frames; conservative abstention, no new actions, no learned benefit',out},null,2)+'\n');console.log(JSON.stringify(out.map(x=>({seed:x.seed,arm:x.arm,counts:x.counts,scopes:x.scopes}))));
