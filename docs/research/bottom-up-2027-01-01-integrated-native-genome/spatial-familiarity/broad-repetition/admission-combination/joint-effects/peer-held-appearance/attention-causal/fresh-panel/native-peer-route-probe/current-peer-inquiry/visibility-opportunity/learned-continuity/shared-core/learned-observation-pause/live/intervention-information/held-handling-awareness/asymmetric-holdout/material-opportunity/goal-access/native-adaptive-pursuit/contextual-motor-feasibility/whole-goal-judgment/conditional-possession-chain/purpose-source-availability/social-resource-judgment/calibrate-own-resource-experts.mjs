import fs from 'node:fs';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import {forecastOwnResourceFromPrivatePrefix} from '../../../../../../../../../../../../../../../../../../../../../../../../../../../../dna/experimental/private-peer-resource-judgment.mjs';
import {selectOwnResourceExpert} from '../../../../../../../../../../../../../../../../../../../../../../../../../../../../dna/experimental/own-resource-expert-arbitration.mjs';
const [out,...files]=process.argv.slice(2),lives=[],K=['actor','session','epoch','scene'],same=(a,b)=>K.every(k=>a[k]===b[k]),scope=r=>Object.fromEntries(K.map(k=>[k,r[k]]));
const score=(qs,k)=>({n:qs.length,brier:qs.reduce((s,q)=>s+(q[k]-Number(q.actual))**2,0),high:qs.filter(q=>q[k]>=.8).length,highCorrect:qs.filter(q=>q[k]>=.8&&q.actual).length,low:qs.filter(q=>q[k]<=.2).length,lowCorrect:qs.filter(q=>q[k]<=.2&&!q.actual).length});
for(const file of files){
 const l=JSON.parse(zlib.gunzipSync(fs.readFileSync(file))).lives[0],reports=[];
 for(const r of l.report){
  const items=r.training.map(x=>x.record),calibrations=[],estimates=[];
  for(const x of items){
   const s=scope(x),before=items.filter(y=>same(s,y)&&y.end<x.start).slice(-128),a=forecastOwnResourceFromPrivatePrefix(s,before,x),b=forecastOwnResourceFromPrivatePrefix(s,before,{...x,depleted:!x.depleted});
   assert.equal(a.reason,'own-prefix-forecast');assert.deepEqual(a,b,'current outcome leaked into forecast');
   assert(a.earlier.every(id=>before.some(y=>y.event===id&&y.end<x.start&&y.target!==x.target)),'future or same-target training');
   calibrations.push({...s,event:x.event,target:x.target,start:x.start,end:x.end,paid:x.paid,kind:'own-paid-resource-calibration',depleted:x.depleted,prediction:a.prediction,ownEvents:a.earlier});
  }
  // Freeze predictions without reading peer audit labels. Selection uses
  // the same person's completed private history and direct query support.
  for(const q of r.queries){
   const sample=items.find(x=>x.epoch===q.epoch&&x.scene===q.scene)??r.scopes?.find(x=>x.epoch===q.epoch&&x.scene===q.scene),s=sample?scope(sample):null;
   if(!s)continue;
   const p=selectOwnResourceExpert(s,{...s,start:q.start,target:q.target,prediction:q.prediction},calibrations);
   assert(p.candidates.every(c=>c.events.every(id=>calibrations.some(x=>x.event===id&&same(s,x)&&x.end<q.start&&x.target!==q.target))),'foreign or future calibration');
   estimates.push({start:q.start,target:q.target,selected:p.selected,probability:p.probability,pose:q.prediction.pose.probability,extent:q.prediction.extent.probability,selection:p});
  }
  for(const e of estimates){const q=r.queries.find(x=>x.start===e.start&&x.target===e.target);e.verified=q.audit.matched;e.actual=q.audit.matched?q.audit.depleted:null;}
  let liveParity=null;
  if(r.liveCalibration){
   const actual=r.liveCalibration,by=(a,b)=>{const differences=[];for(let i=0;i<Math.max(a.length,b.length);i++)if(JSON.stringify(a[i])!==JSON.stringify(b[i]))differences.push({index:i,live:a[i]??null,independent:b[i]??null});return {native:a.length,independent:b.length,differences};};
   const q=estimates.map(e=>{const original=r.queries.find(x=>x.start===e.start&&x.target===e.target);return {actor:r.actor,scene:original.scene,epoch:original.epoch,target:e.target,start:e.start,end:original.end,selected:e.selection};});
   liveParity={calibrations:by(actual.calibrations,calibrations),selections:by(actual.queries,q)};
  }
  const verified=estimates.filter(q=>q.verified),changed=verified.filter(q=>q.selected!=='pose');
  reports.push({actor:r.actor,calibrations,estimates,liveParity,selected:Object.fromEntries(['pose','marginal','appearance','history','extent'].map(k=>[k,verified.filter(q=>q.selected===k).length])),scores:{all:{pose:score(verified,'pose'),calibrated:score(verified,'probability')},changed:{pose:score(changed,'pose'),calibrated:score(changed,'probability')}}});
 }
 const qs=reports.flatMap(r=>r.estimates.filter(e=>e.verified)),changed=qs.filter(x=>x.selected!=='pose'),result={seed:l.seed,seconds:l.seconds,reports,selected:Object.fromEntries(['pose','marginal','appearance','history','extent'].map(k=>[k,qs.filter(q=>q.selected===k).length])),scores:{all:{pose:score(qs,'pose'),calibrated:score(qs,'probability')},changed:{pose:score(changed,'pose'),calibrated:score(changed,'probability')}}};console.log(JSON.stringify({seed:result.seed,seconds:result.seconds,selected:result.selected,scores:result.scores,liveParity:reports.map(r=>r.liveParity?{actor:r.actor,calibrations:{native:r.liveParity.calibrations.native,independent:r.liveParity.calibrations.independent,differences:r.liveParity.calibrations.differences.length},selections:{native:r.liveParity.selections.native,independent:r.liveParity.selections.independent,differences:r.liveParity.selections.differences.length}}:null)}));lives.push(result);
}
fs.writeFileSync(out,zlib.gzipSync(JSON.stringify({lives}),{level:9}));
