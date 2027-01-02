import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {compoundResourceForecast,selectCompoundResourceExpert} from './compound-resource-reliability.mjs';
import {selectOwnResourceExpert} from './own-resource-expert-arbitration.mjs';
const [out,...files]=process.argv.slice(2),lives=[],K=['actor','session','epoch','scene'],same=(a,b)=>K.every(k=>a[k]===b[k]),scope=r=>Object.fromEntries(K.map(k=>[k,r[k]])),key=x=>JSON.stringify(x);
function queryRecord(q,s){
 const fs=q.observed.frames,x=fs.map(f=>[f.item.position.x-f.geometry.body.x,f.item.position.y-f.geometry.body.y]),v=Array.from({length:8},(_,i)=>{const u=i*(x.length-1)/7,j=Math.floor(u),k=Math.min(x.length-1,j+1),t=u-j;return x[j].map((y,l)=>y*(1-t)+x[k][l]*t);}).flat();
 const radius=fs[0].item.outlineRadius,outline=Number.isInteger(radius)&&radius>=1&&radius<=12&&fs.every(f=>f.item.outlineRadius===radius)?radius:null;
 return {...s,target:q.target,start:q.start,history:q.history,cue:JSON.stringify(['shape','color','texture'].map(k=>fs[0].item.appearance[k])),v,frames:fs.length,outline};
}
const baseOnly=p=>{const {appearanceExtent,historyExtent,localSupport,...base}=p;const {appearanceExtent:_a,historyExtent:_b,...ls}=localSupport;return {...base,localSupport:ls};};
const score=(xs,k)=>({n:xs.length,brier:xs.reduce((s,x)=>s+(x[k]-Number(x.actual))**2,0),high:xs.filter(x=>x[k]>=.8).length,highCorrect:xs.filter(x=>x[k]>=.8&&x.actual).length});
for(const file of files){
 const l=JSON.parse(zlib.gunzipSync(fs.readFileSync(file))).lives[0],actors=[];
 for(const r of l.report){
  const items=r.training.map(x=>x.record),calibrations=[],estimates=[];
  for(const x of items){const s=scope(x),prior=items.filter(y=>same(s,y)&&y.end<x.start).slice(-128),z=compoundResourceForecast(s,prior,x),flipped=compoundResourceForecast(s,prior,{...x,depleted:!x.depleted});a.deepEqual(z,flipped);a.equal(z.reason,'own-prefix-forecast');calibrations.push({...s,event:x.event,target:x.target,start:x.start,end:x.end,paid:x.paid,kind:'own-paid-resource-calibration',depleted:x.depleted,prediction:z.prediction,ownEvents:z.earlier});}
  for(const q of r.queries){
   const sample=items.find(x=>x.epoch===q.epoch&&x.scene===q.scene)??r.scopes?.find(x=>x.epoch===q.epoch&&x.scene===q.scene);if(!sample)continue;
   const s=scope(sample),current=queryRecord(q,s),prior=items.filter(x=>same(s,x)&&q.trainedEvents.includes(x.event));a.ok(prior.every(x=>x.end<q.start&&x.target!==q.target));
   const z=compoundResourceForecast(s,prior,current);a.equal(z.reason,'own-prefix-forecast');a.deepEqual(baseOnly(z.prediction),q.prediction,'existing prediction must stay exact');
   const old=selectOwnResourceExpert(s,{...s,target:q.target,start:q.start,prediction:q.prediction},calibrations),expanded=selectCompoundResourceExpert(s,{...s,target:q.target,start:q.start,prediction:z.prediction},calibrations);
   a.deepEqual(old.candidates,expanded.candidates.slice(0,old.candidates.length));a.ok(expanded.candidates.every(c=>c.events.every(id=>calibrations.some(x=>same(s,x)&&x.event===id&&x.end<q.start&&x.target!==q.target))));
   estimates.push({target:q.target,start:q.start,end:q.end,oldSelected:old.selected,selected:expanded.selected,old:old.probability,expanded:expanded.probability,pose:q.prediction.pose.probability,appearanceExtent:z.prediction.appearanceExtent.probability,historyExtent:z.prediction.historyExtent.probability,localSupport:z.prediction.localSupport,selection:expanded});
  }
  // Only now reveal independent peer physical audit labels for scoring.
  for(const e of estimates){const q=r.queries.find(x=>x.target===e.target&&x.start===e.start);e.verified=q.audit.matched;e.actual=q.audit.matched?q.audit.depleted:null;e.laterSight=q.laterSight??null;}
  actors.push({actor:r.actor,calibrations,estimates});
 }
 const xs=actors.flatMap(x=>x.estimates.filter(y=>y.verified)),changed=xs.filter(x=>x.selected!==x.oldSelected),metrics={all:{pose:score(xs,'pose'),old:score(xs,'old'),expanded:score(xs,'expanded')},changed:{old:score(changed,'old'),expanded:score(changed,'expanded')},compoundSupported:xs.filter(x=>x.localSupport.appearanceExtent.supported||x.localSupport.historyExtent.supported).length,selected:Object.fromEntries([...new Set(xs.map(x=>x.selected))].map(k=>[k,xs.filter(x=>x.selected===k).length])),wrongHigh:xs.filter(x=>x.expanded>=.8&&!x.actual).map(x=>({target:x.target,start:x.start,selected:x.selected,old:x.old,expanded:x.expanded,laterSight:x.laterSight}))};
 lives.push({seed:l.seed,seconds:l.seconds,actors,metrics});console.log(JSON.stringify({seed:l.seed,metrics}));
}
fs.writeFileSync(out,zlib.gzipSync(JSON.stringify({lives}),{level:9}));
