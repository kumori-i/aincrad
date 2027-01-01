import fs from 'node:fs';import {createHash} from 'node:crypto';import a from 'node:assert/strict';import {createOwnVisibilityContinuityMemory} from './own-visibility-continuity-memory.mjs';import {forecastRelativeVisibility} from './relative-visibility-forecast.mjs';import {bodyAllows,distance} from './peer-cue.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},key=JSON.stringify,results=[],H=300,R=400;
const features=(current,previous)=>({rangeFraction:distance(current.position,current.peer.position)/R,radialFractionPerSecond:previous?.peer?.id===current.peer.id&&previous.awake&&previous.epoch===current.epoch&&previous.scene===current.scene&&current.at>previous.at&&current.at-previous.at<=.5+1e-8?(distance(current.position,current.peer.position)-distance(previous.position,previous.peer.position))/R/(current.at-previous.at):null});
const label=(frames,t,scope,entity)=>{const future=frames.filter(f=>f.t>t&&f.t<=t+H);if(future.length!==20||future[0].t-t>15||!future.every((f,i)=>f.awake&&f.epoch===scope.epoch&&f.scene===scope.scene&&(!i||f.t-future[i-1].t===15)))return null;return future.some(f=>f.peer?.id!==entity);};
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path)),byActor=new Map(),scopes=new Map(),rows=[];eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 for(const f of d.frames){if(!byActor.has(f.actor))byActor.set(f.actor,[]);byActor.get(f.actor).push(f);}
 for(const q of d.peerRouteQueries){const k=key(q.scope);if(!scopes.has(k))scopes.set(k,{scope:q.scope,queries:[]});scopes.get(k).queries.push(q);}
 for(const {scope:s,queries} of scopes.values()){
  const frames=byActor.get(s.actor);ok(d.rows.some(x=>x.actorId===s.actor&&x.row.token.session===s.session&&x.row.token.epoch===s.epoch));
  const training=[],c={trainingStarts:0,trainingCensored:0,trainingReceived:0,trainingLosses:0,queries:queries.length,censored:0,noPrior:0,evaluated:0,losses:0,geometryEvaluated:0,geometryLosses:0,safeNearRouteQueries:0,safeNearRouteLosses:0};let allow=null;
  const mem=createOwnVisibilityContinuityMemory(s,H,(_,x)=>allow===x?x:null),timeline=[];
  for(let i=0;i<frames.length;i++){const f=frames[i];if(f.epoch!==s.epoch||f.scene!==s.scene||!f.awake||!f.peer?.id||(f.t-15)%H!==0)continue;c.trainingStarts++;const loss=label(frames,f.t,s,f.peer.id);if(loss===null){c.trainingCensored++;continue;}
   const x={...s,source:f.peer.id,startTick:f.t,recognizedTick:f.t+H,visibleAtStart:true,complete:true,loss,features:features(f,frames[i-2]),provenance:'own-visible-continuity-observation',authority:false};
   training.push(x);timeline.push({t:x.recognizedTick,kind:'learn',x});
  }
  for(const q of queries)timeline.push({t:q.t,kind:'query',q});
  timeline.sort((a,b)=>a.t-b.t||(a.kind===b.kind?0:a.kind==='query'?-1:1));
  const errors={general:0,distance:0,specific:0,persistence:0,neutral:0},geometryErrors={general:0,distance:0,specific:0,persistence:0,geometry:0},safeErrors={general:0,distance:0,specific:0,persistence:0};
  const evaluated=[];
  for(const event of timeline){
   if(event.kind==='learn'){allow=event.x;const z=mem.receive(event.x);allow=null;eq(z.reason,'retained-own-visibility-window');eq(z.authority,false);c.trainingReceived++;if(event.x.loss)c.trainingLosses++;continue;}
   const q=event.q,i=frames.findIndex(f=>f.t===q.prior.t&&f.epoch===s.epoch&&f.scene===s.scene);ok(i>=0);const prev=frames[i];eq(prev.peer,q.prior.peer);eq(prev.position,q.position);ok(prev.t<q.t&&q.t-prev.t<=15);eq(q.distance,distance(q.position,q.peer.position));
   const curr={...s,t:q.t,at:q.at,position:q.position,peer:q.peer,awake:true},featuresNow=features(curr,frames[i-1]),p=mem.predict({...s,source:q.peer.id,t:q.t,visible:true,features:featuresNow});eq(p.authority,false);
   const actual=label(frames,q.t,s,q.peer.id);if(actual===null){c.censored++;continue;}if(p.reason!=='own-observed-continuity-estimate'){c.noPrior++;continue;}
   c.evaluated++;const y=actual?1:0;if(actual)c.losses++;
   const scores={general:p.general.p,distance:p.distance.p,specific:p.specific.p,persistence:0,neutral:.5};for(const [k,v] of Object.entries(scores))errors[k]+=(v-y)**2;
   const safe=!q.protected&&bodyAllows(q.body,q.lifecycle)&&q.route&&distance(q.route.target,q.peer.position)<=80;
   if(safe){c.safeNearRouteQueries++;if(actual)c.safeNearRouteLosses++;for(const k of Object.keys(safeErrors))safeErrors[k]+=(scores[k]-y)**2;}
   const projection=frames.slice(Math.max(0,i-2),i+1).map(f=>({...s,epoch:f.epoch,scene:f.scene,t:f.t,at:f.at,entity:f.peer?.id,visible:f.awake&&!!f.peer,observerPosition:f.position,entityPosition:f.peer?.position}));
   projection.push({...s,t:q.t,at:q.at,entity:q.peer.id,visible:true,observerPosition:q.position,entityPosition:q.peer.position});
   const geo=forecastRelativeVisibility(s,projection,{radius:R,maxGapSeconds:.25,horizonSeconds:5});eq(geo.authority,false);
   if(typeof geo.predictedRangeLoss==='boolean'){c.geometryEvaluated++;if(actual)c.geometryLosses++;for(const k of Object.keys(geometryErrors))geometryErrors[k]+=((k==='geometry'?(geo.predictedRangeLoss?1:0):scores[k])-y)**2;}
   evaluated.push({t:q.t,at:q.at,features:featuresNow,priorCounts:{general:p.general.count,distance:p.distance.count,specific:p.specific.count},scores,geometry:geo.predictedRangeLoss??null,actualLoss:actual,safeNearRoute:!!safe,priorAppearance:q.priorAppearance});
  }
  const avg=(x,n)=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,n?v/n:null]));
  rows.push({actor:s.actor,scope:s,counts:c,errors,brier:avg(errors,c.evaluated),geometryErrors,geometryBrier:avg(geometryErrors,c.geometryEvaluated),safeErrors,safeBrier:avg(safeErrors,c.safeNearRouteQueries),trainingHash:createHash('sha256').update(key(training)).digest('hex'),finalMemory:mem.inspect(),evaluated});
 }
 results.push({seed:d.site.ecologySeed,arm:d.peerInquiryArm??'read-only-baseline',actors:rows});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,results},null,2)+'\n');console.log(JSON.stringify({checks,results:results.map(r=>({seed:r.seed,actors:r.actors.map(({actor,counts,brier,geometryBrier,safeBrier})=>({actor,counts,brier,geometryBrier,safeBrier}))}))}));
