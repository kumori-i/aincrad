// Prospective sensory hypotheses for currently visible locations, only
// completed own reversible transitions in the past. Native choice
// and later optional/ordinary re-entry are not influenced by this audit.
import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnAmbientAxisTransfer} from './own-ambient-axis-transfer.mjs';
const key=JSON.stringify,same=(a,b)=>key(a)===key(b),scope=f=>({actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene}),ambient=f=>[f.ambient.warmth,f.ambient.wind,f.ambient.precipitation],ctx=f=>[f.ambient.weather,f.ambient.timeOfDay],appearance=c=>[c.appearance.shape,c.appearance.texture,c.appearance.color],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},out=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const frames=new Map(d.recessFrames.map(f=>[key([f.actor,f.session,f.epoch,f.scene,f.at]),f])),byActor=new Map(),models=new Map(),bodies=new Map(d.menuBodies.map(x=>[key([x.actor,x.t]),x])),routes=new Map(d.spatialRoutes.map(x=>[key([x.actor,x.t]),x])),forecasts=[],counts={},inc=k=>counts[k]=(counts[k]??0)+1;
 for(const r of d.recessTransitions){
  const s=scope(r);for(const z of [r.before,r.inside,r.after]){const f=frames.get(key([r.actor,r.session,r.epoch,r.scene,z.at]));ok(f&&f.awake);eq(z.position,f.position);eq(z.ambient,ambient(f));eq(r.context,ctx(f));const c=f.cues.find(x=>x.id===r.cue.id);ok(c);eq(appearance(c),r.cue.appearance);}
 }
 for(const f of d.recessFrames){if(!byActor.has(f.actor))byActor.set(f.actor,[]);byActor.get(f.actor).push(f);}
 const ptr=new Map();
 for(const m of d.menus){
  const actor=m.view.actor,l=byActor.get(actor)??[],p=ptr.get(actor)??{i:-1};while(p.i+1<l.length&&l[p.i+1].t<m.t)p.i++;ptr.set(actor,p);const f=l[p.i];
  if(!f||!f.session||!f.awake||m.need!=='understanding'||!m.actualMatch||m.t-f.t>15||m.view.epoch!==f.epoch||m.view.scene!==f.scene||!same(f.position,m.view.position))continue;
  const b=bodies.get(key([actor,m.t]));ok(b);if(!same(b.body,f.body))continue;
  const s=scope(f),k=key(s);if(!models.has(k)){let permit=null;const model=createOwnAmbientAxisTransfer(s,(_,r)=>r===permit?r:null);models.set(k,{model,last:-1,receive(r){permit=r;try{return model.receive(r);}finally{permit=null;}}});}
  const slot=models.get(k),prior=d.recessTransitions.filter(r=>same(scope(r),s)&&r.at<m.at&&r.at>slot.last).sort((a,b)=>a.at-b.at);
  for(const r of prior){eq(slot.receive(r).reason,'recorded');slot.last=r.at;}
  for(const c of f.cues.filter(c=>dist(f.position,c.position)>40)){
   inc('current-visible-location');const q={...s,at:m.at,cue:{id:c.id,appearance:appearance(c)},context:ctx(f),ambient:ambient(f)},z=slot.model.query(q);eq(z.authority,false);
   const newAxis=z.axes.filter(a=>a.reason==='tentative-axis'&&a.tier!=='exact-context'&&a.expected!==q.ambient[['warmth','wind','precipitation'].indexOf(a.axis)]);
   if(!newAxis.length){inc('no-new-changed-axis');continue;}
   ok(newAxis.every(a=>a.priorAt.every(t=>t<q.at)));inc('tentative-changed-axis');
   const route=routes.get(key([actor,m.t]))?.result.find(r=>r.id===c.id&&r.option&&dist(r.option.target,c.position)<=40)??null;
   const nativeMoves=m.trace.choices.filter(x=>x.action.type==='move'&&x.action.target&&dist(x.action.target,c.position)<=40).map(x=>x.action);forecasts.push({actor,t:m.t,at:m.at,scope:s,query:q,body:b.body,prediction:newAxis,plannedNear:route?.option??null,nativeMoves,actual:m.actual});
  }
 }
 const scored=[];
 for(const r of d.recessTransitions){
  const candidates=forecasts.filter(f=>f.actor===r.actor&&same(f.scope,scope(r))&&f.query.cue.id===r.cue.id&&f.at<r.before.at&&same(f.query.context,r.context)&&same(f.query.ambient,r.before.ambient));
  if(!candidates.length)continue;const p=candidates.at(-1),axes=p.prediction.map(x=>{const i=['warmth','wind','precipitation'].indexOf(x.axis);return {...x,actual:r.inside.ambient[i],correct:x.expected===r.inside.ambient[i],baselineCorrect:p.query.ambient[i]===r.inside.ambient[i]};});scored.push({forecastAt:p.at,actualAt:r.at,actor:r.actor,cue:r.cue.id,axes});
 }
 out.push({seed:d.site.ecologySeed,arm:d.noveltyArm,counts,distinctForecastLocations:new Set(forecasts.map(f=>key([f.scope,f.query.cue.id]))).size,distinctNativeRouteLocations:new Set(forecasts.filter(f=>f.plannedNear).map(f=>key([f.scope,f.query.cue.id]))).size,forecasts,scored});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,interpretation:'own prior-only tentative changed sensory axes at actual current menus; later natural matching observations scored without action authority',out},null,2)+'\n');console.log(JSON.stringify(out.map(r=>({seed:r.seed,arm:r.arm,counts:r.counts,locations:r.distinctForecastLocations,routes:r.distinctNativeRouteLocations,scored:r.scored.length}))));
