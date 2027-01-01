import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createVisualRangeMemory,VISUAL_RANGE_RULES as R} from './visual-range-memory.mjs';import {cue,distance} from './peer-cue.mjs';
const key=JSON.stringify,eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,latest=xs=>[...new Map(xs.map(r=>[r.target,r])).values()],range=d=>d<=R.near?'near':d<=R.local?'local':'far',trend=(a,b)=>b-a>R.trendTolerance?'receding':b-a< -R.trendTolerance?'closing':'stable';let checks=0;const out=[];
const mode=process.argv[3];ok(['local','co-visible'].includes(mode));
for(const file of process.argv.slice(4)){
 const d=JSON.parse(fs.readFileSync(file));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const useLocal=mode==='local';if(useLocal)ok(Array.isArray(d.localObjectFrames));
 const fs0=(useLocal?d.localObjectFrames:d.frames).map(f=>({...f,awake:useLocal?f.awake:!!(f.awake&&f.peer)})),map=new Map(fs0.map(x=>[key([x.actor,x.t]),x])),rowsByActor={},pointers={},tokens={},models=new Map(),scopes=new Map(),generation={},counts={},censor={},resolved=[],stats=[],allForecasts=[];
 for(const x of d.rows)(rowsByActor[x.actorId]??=[]).push(x);
 function scopeAt(f){const rows=rowsByActor[f.actor]??[];let i=pointers[f.actor]??0,r=tokens[f.actor];while(i<rows.length&&rows[i].t<=f.t){const z=rows[i++];if(z.row.kind==='request')r=z.row.token;}pointers[f.actor]=i;if(r){tokens[f.actor]=r;if(r.epoch===f.epoch)return {actor:f.actor,session:r.session,epoch:f.epoch,scene:f.scene};}return null;}
 for(const f of fs0){
  const s=scopeAt(f);if(!s)continue;const k=key(s),old=scopes.get(f.actor);
  if(old&&old!==k){const z=models.get(old);stats.push({scope:old,stats:z.stats()});for(const e of z.close())inc(censor,e.reason);models.delete(old);}
  scopes.set(f.actor,k);if(!models.has(k)){generation[f.actor]=(generation[f.actor]??0)+1;models.set(k,createVisualRangeMemory(s));}
  for(const e of models.get(k).observe({...f,session:s.session})){
   eq(e.authority,false);
   if(e.reason==='forecast'){inc(counts,'forecast');allForecasts.push({...e.forecast,generation:generation[f.actor]});}
   else if(e.reason==='resolved'){inc(counts,'resolved');resolved.push({...e.record,generation:generation[f.actor]});}
   else if(e.target)inc(censor,e.reason);
  }
 }
 for(const [k,m] of models){stats.push({scope:k,stats:m.stats()});for(const e of m.close())inc(censor,e.reason);}
 const scores={all:{n:0,contextRange:0,priorRange:0,persistenceRange:0,contextTrend:0,priorTrend:0,persistenceTrend:0},supported:{n:0,contextRange:0,priorRange:0,persistenceRange:0,contextTrend:0,priorTrend:0,persistenceTrend:0},actors:{}};
 const targets=new Set(),supportedTargets=new Set(),sources={};
 const brier=(ps,k)=>Object.entries(ps).reduce((n,[x,p])=>n+(p-Number(x===k))**2,0);
 function score(s,r){s.n++;s.contextRange+=brier(r.forecast.range,r.outcomeRange);s.priorRange+=brier(r.baseline.range,r.outcomeRange);s.persistenceRange+=brier(r.persistence.range,r.outcomeRange);s.contextTrend+=brier(r.forecast.trend,r.outcomeTrend);s.priorTrend+=brier(r.baseline.trend,r.outcomeTrend);s.persistenceTrend+=brier(r.persistence.trend,r.outcomeTrend);}
 for(const r of resolved){
  const query=map.get(key([r.actor,r.t])),previous=map.get(key([r.actor,r.t-R.frameStep])),end=map.get(key([r.actor,r.endTick]));ok(query&&previous&&end&&query.awake&&previous.awake&&end.awake);eq(r.endTick-r.t,R.horizonTicks);
  const o=query.objects.find(x=>x.id===r.target),p=previous.objects.find(x=>x.id===r.target),z=end.objects.find(x=>x.id===r.target);ok(o&&p&&z&&cue(o)===r.cue&&cue(z)===r.cue&&cue(p)===r.cue);
  eq(distance(query.position,o.position),r.distance);eq(distance(end.position,z.position),r.endDistance);eq(r.outcomeRange,range(r.endDistance));eq(r.outcomeTrend,trend(r.distance,r.endDistance));
  for(let t=r.t;t<=r.endTick;t+=R.frameStep){const f=map.get(key([r.actor,t]));ok(f?.awake&&f.epoch===r.epoch&&f.scene===r.scene&&distance(f.position,r.observer)<=R.stillObserverTolerance&&f.objects.some(x=>x.id===r.target&&cue(x)===r.cue));}
  // At the same tick earlier pending outcomes resolve before new
  // anchors, but are strictly excluded from this prospective inference.
  // They can still evict earlier rows from the bounded ring.
  const priorAll=resolved.filter(x=>x.actor===r.actor&&x.session===r.session&&x.epoch===r.epoch&&x.scene===r.scene&&x.generation===r.generation&&x.endTick<=r.t).slice(-R.limit).filter(x=>x.endTick<r.t&&x.target!==r.target&&x.range===r.range);
  eq(r.baselineCount,latest(priorAll).length);eq(r.conditionalCount,latest(priorAll.filter(x=>x.cue===r.cue&&x.motion===r.motion&&x.priorTrend===r.priorTrend)).length);
  eq(r.baselineCount,r.baselineDistinct);eq(r.conditionalCount,r.conditionalDistinct);targets.add(key([r.actor,r.session,r.epoch,r.target]));inc(sources,r.cue);
  score(scores.all,r);if(r.supported){ok(r.conditionalDistinct>=R.minDistinct&&r.baselineDistinct>=R.minDistinct);score(scores.supported,r);supportedTargets.add(key([r.actor,r.session,r.epoch,r.target]));const slot=scores.actors[r.actor]??(scores.actors[r.actor]={n:0,contextRange:0,priorRange:0,persistenceRange:0,contextTrend:0,priorTrend:0,persistenceTrend:0});score(slot,r);}
 }
 out.push({seed:d.site.ecologySeed,needArm:d.needArm,seconds:d.seconds,mode,counts,censor,distinctActorTargets:targets.size,supportedActorTargets:supportedTargets.size,scores,sources,stats,resolvedHash:createHash('sha256').update(key(resolved)).digest('hex'),supportedExamples:resolved.filter(x=>x.supported).slice(0,16)});
 console.log(JSON.stringify({seed:d.site.ecologySeed,arm:d.needArm,mode,counts,censor,targets:targets.size,supportedTargets:supportedTargets.size,scores,sources}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out,interpretation:'prospective distinct visual object distance-band/trend only, not physical reach or action selection; missing visibility and observer displacement censored'},null,2)+'\n');
