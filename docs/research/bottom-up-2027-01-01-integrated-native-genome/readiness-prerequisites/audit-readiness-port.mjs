import fs from 'node:fs';import a from 'node:assert/strict';
import {createOwnReadinessMemory} from './own-readiness.mjs';import {ownMenuBatch} from './native-readiness-port.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const paths=process.argv.slice(3),results=[];let assertions=0;const eq=(x,y)=>{a.deepEqual(x,y);assertions++;};
for(const p of paths){
 const d=JSON.parse(fs.readFileSync(p)),learners=new Map(),seen=new Set(),earlierTargets=new Set(),scores={},gate=[],firsts=[];
 for(const m of d.menus){
  const actor=m.view.actor,req=d.rows.find(x=>x.actorId===actor&&x.t===m.t&&x.row.kind==='request'&&x.row.token.epoch===m.view.epoch);
  if(!req)continue;
  const scope={actor,session:req.row.token.session,epoch:m.view.epoch,scene:m.view.scene},id=JSON.stringify(scope);
  if(!learners.has(id))learners.set(id,createOwnReadinessMemory(scope,(owner,evidence)=>owner===actor?ownMenuBatch(scope,evidence,DISCOVERY_RULES.reach):null));
  const mem=learners.get(id),batch=ownMenuBatch(scope,m,DISCOVERY_RULES.reach);
  if(!batch)continue;
  if(actor==='aster'&&m.t===10550){
   for(const motor of ['grasp','pull','strike'])gate.push({motor,context:batch.context,prediction:mem.predict({...scope,t:m.t,target:'unknown-successor',cue:'["round","red-green","smooth"]',context:batch.context,motor})});
  }
  const knownBefore=new Set(earlierTargets);
  for(const r of batch.rows){
   const k=JSON.stringify([scope,r.target,r.cue,batch.context,r.motor]),targetKey=JSON.stringify([scope,r.target]);if(seen.has(k))continue;seen.add(k);
   const q={...scope,t:m.t,target:r.target,cue:r.cue,context:batch.context,motor:r.motor},z=mem.predict(q);
   a.ok(z);assertions++;eq(z.contextGuaranteed,false);a.ok(!z.matched.some(x=>x.target===r.target));assertions++;
   const label=Number(r.available),record={t:m.t,target:r.target,cue:r.cue,context:batch.context,actual:label,baseline:z.baseline.p,contextual:z.contextual.p,selected:z.selected,matched:z.matched.length,tentative:z.tentative,newTarget:!knownBefore.has(targetKey)};
   const sk=actor+'/'+r.motor;(scores[sk]??=[]).push(record);
  }
  for(const r of batch.rows)earlierTargets.add(JSON.stringify([scope,r.target]));
  eq(mem.receive(m),batch.rows.length);eq(mem.receive(m),null);
 }
 const stats={};for(const [k,rows] of Object.entries(scores)){
  function summary(rs){const n=rs.length;if(!n)return {n};const b=field=>rs.reduce((sum,r)=>sum+(r[field]-r.actual)**2,0)/n,paired=rs.filter(r=>r.tentative!==null);
   return {n,positive:rs.filter(r=>r.actual).length,baselineBrier:b('baseline'),contextBrier:b('contextual'),selectiveBrier:b('selected'),paired:paired.length,correct:paired.filter(r=>r.tentative===r.actual).length,
    wrong:paired.filter(r=>r.tentative!==r.actual).length,abstain:n-paired.length,wrongUnavailable:paired.filter(r=>r.tentative===0&&r.actual===1).length,wrongAvailable:paired.filter(r=>r.tentative===1&&r.actual===0).length,targets:new Set(paired.map(r=>r.target)).size};}
  stats[k]={all:summary(rows),firstTarget:summary(rows.filter(r=>r.newTarget))};
 }
 // all records compact enough to reproduce exact denominator, not raw world.
 results.push({seed:d.site.ecologySeed,menus:d.menus.length,ecologyValidation:d.ecologyValidation,proofDiagnostics:d.proofDiagnostics.length,stats,gate});
}
const out={assertions,results};fs.writeFileSync(process.argv[2],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
