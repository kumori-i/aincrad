import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {features,predict} from './private-held-gesture.mjs';import {normalizedVector,chooseOrientationExpert} from './orientation-geometry.mjs';
let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1,out=[];
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','peerRouteQueries','appraisalEvents','spatialQueries','noveltyQueries','sampleQueries','needQueries','thermalQueries','jointChoices','peerAppearanceSelections','metabolicReceipts','authenticBodyFeedback','chainReceipts','socialPredictions','archiveForecasts','menuBodies','accepted','expressionWitnesses','locationFrames','recessFrames'];
function predictions(earlier,x){const raw=predict(earlier,x),nx=normalizedVector(x),normalized=nx?predict(earlier.filter(r=>r.normalized).map(r=>({...r,x:r.normalized})),nx):{reason:'invalid-orientation-reference',options:[]};return {raw,normalized};}
for(let i=3;i<process.argv.length;i+=2){
 const d=JSON.parse(fs.readFileSync(process.argv[i])),b=JSON.parse(fs.readFileSync(process.argv[i+1]));eq(d.site,b.site);eq(d.plannedSeconds,900);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const cut=54000,prefix={};for(const k of fields){const p=x=>x[k].filter(y=>y.t<=cut&&(k!=='contacts'||y.endTick<=cut));eq(p(d),p(b),k);prefix[k]=hash(p(b));}
 const rs=new Map();for(const x of d.rows){const k=JSON.stringify(x.row.token);if(!rs.has(k))rs.set(k,[]);rs.get(k).push(x);}
 const paid=[...rs.values()].flatMap(xs=>{const r=xs.find(x=>x.row.kind==='request'),z=xs.find(x=>x.row.kind==='dispatch-return'),e=xs.find(x=>x.row.kind==='completion');return r&&z?.row.admitted&&!z.row.threw&&e?.row.result.durationSeconds>0?[{actor:r.actorId,start:r.t,end:e.t,event:e.row.eventId,motor:z.row.normalizedRequest.type,target:z.row.normalizedRequest.targetId,paid:e.row.result.durationSeconds,token:r.row.token}]:[];});
 const totals={},actors=[];
 for(const p of d.heldGestureLive){
  const actor=p.scope.actor,stream=d.heldHandlingFrames.filter(x=>x.actor===actor),counts={},trace=[];eq(p.calibrations.length,p.templates.length);
  for(const r of p.templates){
   const own=paid.find(x=>same(x.token,r.token));ok(own);eq(own.actor,actor);eq(own.event,r.event);eq(own.paid,r.paid);eq(own.motor,r.motor);
   const fs=stream.filter(x=>x.t>r.start&&x.t<r.end&&x.epoch===r.epoch&&x.scene===r.scene&&x.own.visibility==='handling'&&x.own.item.id===r.target);ok(fs.length>=4);eq(r.x,features(fs.map(x=>x.own)));eq(r.normalized,normalizedVector(r.x));
   const earlier=p.templates.filter(x=>x.end<r.start&&x.epoch===r.epoch&&x.scene===r.scene).slice(-64),z=predictions(earlier,r.x),c=p.calibrations.find(x=>x.event===r.event);ok(c);eq(c.actual,r.motor);eq(c.start,r.start);eq(c.end,r.end);eq(c.raw,z.raw);eq(c.normalized,z.normalized);inc(counts,'own-calibrations');
  }
  for(const q of p.queries){
   const fs=stream.filter(x=>x.t>=q.start&&x.t<=q.end&&x.peer.visibility==='handling'&&x.peer.item.id===q.target);ok(fs.length>=4);const first=fs[0],earlier=p.templates.filter(r=>r.end<q.start&&r.epoch===first.epoch&&r.scene===first.scene).slice(-64),x=features(fs.map(y=>y.peer)),z=predictions(earlier,x);eq(z.raw,q.raw);eq(z.normalized,q.normalized);eq(q.ownEarlier,earlier.length);
   const e=chooseOrientationExpert(p.calibrations.filter(r=>r.end<q.start&&r.epoch===first.epoch&&r.scene===first.scene));eq(q.expert,e);eq(q.prediction,z[e.selected]);inc(counts,'selected-'+e.selected);
   const truth=paid.filter(x=>x.actor===q.peer&&x.target===q.target&&x.start<q.start&&x.end>q.end&&q.start-x.start<=15&&x.end-q.end<=15);if(truth.length!==1){inc(counts,'unscored-partial');continue;}
   const actual=truth[0].motor,prev=stream.find(f=>f.t===q.start-15),next=stream.find(f=>f.t===q.end+15),strict=prev?.peer.visibility==='still'&&next?.peer.visibility==='still';
   for(const [name,r] of [['raw',q.raw],['normalized',q.normalized],['adaptive',q.prediction]])inc(counts,name+'-'+(r.reason!=='tentative-own-pattern-match'?'abstained':r.motor===actual?'correct':'wrong'));
   trace.push({actor,peer:q.peer,start:q.start,end:q.end,target:q.target,actual,strict,chosen:e.selected,priorCalibration:e.count,raw:q.raw.motor??null,normalized:q.normalized.motor??null,adaptive:q.prediction.motor??null});
  }
  for(const [k,v] of Object.entries(counts))totals[k]=(totals[k]??0)+v;
  actors.push({actor,counts,firstAlternative:p.queries.find(q=>q.expert.selected==='normalized')??null,trace});
 }
 out.push({seed:d.site.ecologySeed,prefix,totals,actors});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,totals:x.totals,actors:x.actors.map(y=>({actor:y.actor,counts:y.counts,firstAlternative:y.firstAlternative&&y.firstAlternative.start}))}))}));
