import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnContextRevisitInquiry} from './own-context-revisit-inquiry.mjs';
const key=JSON.stringify,same=(a,b)=>key(a)===key(b),scope=f=>({actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene}),appearance=c=>[c.appearance.shape,c.appearance.texture,c.appearance.color],context=f=>[f.ambient.weather,f.ambient.timeOfDay],ambient=f=>[f.ambient.warmth,f.ambient.wind,f.ambient.precipitation],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},out=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const byActor=new Map(),frames=new Map(d.recessFrames.map(f=>[key([f.actor,f.session,f.epoch,f.scene,f.at]),f])),owned=[],models=new Map(),ptr=new Map(),bodies=new Map(d.menuBodies.map(b=>[key([b.actor,b.t]),b])),counts={},offers=[],inc=k=>counts[k]=(counts[k]??0)+1;
 for(const r of d.recessTransitions){let pos=null;for(const z of [r.before,r.inside,r.after]){const f=frames.get(key([r.actor,r.session,r.epoch,r.scene,z.at]));ok(f&&f.awake);eq(f.position,z.position);eq(ambient(f),z.ambient);eq(context(f),r.context);const c=f.cues.find(c=>c.id===r.cue.id);ok(c);eq(appearance(c),r.cue.appearance);if(pos)eq(c.position,pos);else pos=c.position;}owned.push({...r,cue:{...r.cue,position:pos}});}
 for(const f of d.recessFrames){if(!byActor.has(f.actor))byActor.set(f.actor,[]);byActor.get(f.actor).push(f);}
 for(const m of d.menus){
  const actor=m.view.actor,l=byActor.get(actor)??[],p=ptr.get(actor)??{i:-1};while(p.i+1<l.length&&l[p.i+1].t<m.t)p.i++;ptr.set(actor,p);const f=l[p.i];
  if(!f||!f.session||!f.awake||m.need!=='understanding'||!m.actualMatch||m.t-f.t>15||m.view.epoch!==f.epoch||m.view.scene!==f.scene||!same(f.position,m.view.position))continue;
  const b=bodies.get(key([actor,m.t]));ok(b);if(!same(f.body,b.body))continue;
  const s=scope(f),k=key(s);if(!models.has(k)){let permit=null;const model=createOwnContextRevisitInquiry(s,(_,r)=>r===permit?r:null,()=>null);models.set(k,{model,last:-1,receive(r){permit=r;try{return model.experience(r);}finally{permit=null;}}});}
  const slot=models.get(k);for(const r of owned.filter(x=>same(scope(x),s)&&x.at<m.at&&x.at>slot.last).sort((a,b)=>a.at-b.at)){eq(slot.receive(r).reason,'recorded-observation');slot.last=r.at;}
  const q={...s,at:m.at,awake:true,position:m.view.position,context:context(f),ambient:ambient(f),cues:f.cues},z=slot.model.query(q);eq(z.authority,false);inc(z.reason);
  for(const c of z.candidates){ok(c.tentative.every(x=>x.priorAt.every(t=>t<m.at)));const native=m.trace.choices.filter(o=>o.action.type==='move'&&o.action.target&&dist(o.action.target,c.position)<=40).map(o=>o.action);offers.push({actor,t:m.t,at:m.at,candidate:c,body:b.body,actual:m.actual,nativeNearMoves:native,authority:false});}
 }
 out.push({seed:d.site.ecologySeed,arm:d.noveltyArm,counts,offers,distinct:new Set(offers.map(o=>key([o.actor,o.candidate.id,o.candidate.context,o.candidate.ambient]))).size,nativeNear:offers.filter(o=>o.nativeNearMoves.length).length});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,interpretation:'actual prior own reversible observations, newly sensed conditions at same known visible location, no action selection or assumed body benefit',out},null,2)+'\n');console.log(JSON.stringify(out.map(r=>({seed:r.seed,arm:r.arm,counts:r.counts,offers:r.offers.length,distinct:r.distinct,nativeNear:r.nativeNear}))));
