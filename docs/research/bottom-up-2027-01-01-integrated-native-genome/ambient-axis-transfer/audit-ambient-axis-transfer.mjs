import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnAmbientAxisTransfer} from './own-ambient-axis-transfer.mjs';
const key=JSON.stringify,same=(a,b)=>key(a)===key(b),scope=x=>({actor:x.actor,session:x.session,epoch:x.epoch,scene:x.scene}),ambient=f=>[f.ambient.warmth,f.ambient.wind,f.ambient.precipitation],context=f=>[f.ambient.weather,f.ambient.timeOfDay],appearance=c=>[c.appearance.shape,c.appearance.texture,c.appearance.color];let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},all=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const frames=new Map(d.recessFrames.map(f=>[key([f.actor,f.session,f.epoch,f.scene,f.at]),f])),models=new Map(),predictions=[],counts={},inc=k=>counts[k]=(counts[k]??0)+1;
 for(const r of [...d.recessTransitions].sort((a,b)=>a.at-b.at)){
  const s=scope(r),k=key(s);let slot=models.get(k);
  if(!slot){let permit=null;const model=createOwnAmbientAxisTransfer(s,(_,r)=>r===permit?r:null);slot={model,receive(r){permit=r;try{return model.receive(r);}finally{permit=null;}}};models.set(k,slot);}
  // Native adjudication is exact individual visual/location sensations.
  for(const z of [r.before,r.inside,r.after]){const f=frames.get(key([r.actor,r.session,r.epoch,r.scene,z.at]));ok(f&&f.awake);eq(f.position,z.position);eq(ambient(f),z.ambient);eq(context(f),r.context);const c=f.cues.find(c=>c.id===r.cue.id);ok(c);eq(appearance(c),r.cue.appearance);}
  // A record is only available starting after the earlier completed exit.
  const q={...s,at:r.before.at,cue:r.cue,context:r.context,ambient:r.before.ambient},z=slot.model.query(q);eq(z.authority,false);
  const forecasts=z.axes.map((x,i)=>{
   if(x.reason!=='tentative-axis'){inc(x.reason);return {axis:x.axis,reason:x.reason,actual:r.inside.ambient[i],baseline:r.before.ambient[i]};}
   ok(x.priorAt.every(t=>t<q.at));eq(x.authority,false);inc(x.tier);
   return {...x,actual:r.inside.ambient[i],baseline:r.before.ambient[i],correct:x.expected===r.inside.ambient[i],baselineCorrect:r.before.ambient[i]===r.inside.ambient[i],actualChanged:r.before.ambient[i]!==r.inside.ambient[i]};
  });
  predictions.push({actor:r.actor,scope:s,at:q.at,cue:r.cue,context:r.context,forecasts});
  eq(slot.receive(r).reason,'recorded');
 }
 const scores={};for(const p of predictions)for(const f of p.forecasts)if(f.reason==='tentative-axis'){const r=scores[f.tier]??={n:0,correct:0,baselineCorrect:0,changed:0,changedCorrect:0};r.n++;r.correct+=Number(f.correct);r.baselineCorrect+=Number(f.baselineCorrect);r.changed+=Number(f.actualChanged);r.changedCorrect+=Number(f.actualChanged&&f.correct);}
 all.push({seed:d.site.ecologySeed,arm:d.noveltyArm,transitions:d.recessTransitions.length,counts,scores,predictions});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,interpretation:'only prior verified reversible visual/sensory transition; cross-context tentative per-axis hypotheses; no semantic purpose, bodily reward or decision authority',out:all},null,2)+'\n');
console.log(JSON.stringify(all.map(x=>({seed:x.seed,arm:x.arm,transitions:x.transitions,counts:x.counts,scores:x.scores}))));
