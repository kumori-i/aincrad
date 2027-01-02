// Prospectively screen actual optional material-disturbance opportunities
// after an own paid sample, using only learned prior feedback latency. The
// ordinary host already defines release/strike/pull as disturbances; here
// we learn a context-specific uncertainty window instead of a fixed 45s.
// Read-only, no change to urgent care, dose, or native menu.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {createOwnDelayedEffectMemory} from './host/own-delayed-effect.mjs';
import {relevantNeeds} from '../../../../dna/experimental/body-relevance.mjs';
const [out,file,host]=process.argv.slice(2),d=JSON.parse(zlib.gunzipSync(fs.readFileSync(file))),{bodyAllows}=await import('file://'+host+'/peer-cue.mjs'),cue=o=>o?.appearance?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null,same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),models=new Map(),counts={},records=[];
for(const m of d.menus){
 if(!m.actualMatch||m.need!=='understanding'||m.trace.selected!==0||m.trace.selected===m.trace.sequence||m.trace.selected===m.trace.freeHand)continue;
 const b=m.trace.choices[0],target=b.action.targetId,body=d.menuBodies.find(x=>x.actor===m.view.actor&&x.t===m.t);
 if(!['release','strike','pull'].includes(b.action.type)||!m.view.inventory.includes(target)||!body||!bodyAllows(body.body,body.lifecycle))continue;
 const o=m.view.objects.find(x=>x.id===target&&x.scene===m.view.scene);if(!o||!cue(o))continue;
 const prior=d.metabolicReceipts.filter(x=>x.actor===m.view.actor&&x.receipt.token.epoch===m.view.epoch&&x.t<m.t&&x.request.type==='sample'&&x.request.targetId===target&&x.receipt.result.ok&&x.receipt.result.durationSeconds>0&&x.receipt.result.ingestionId).at(-1);
 if(!prior)continue;
 const req=d.rows.find(x=>x.row.kind==='request'&&same(x.row.token,prior.receipt.token)),s={actor:m.view.actor,session:prior.receipt.token.session,epoch:m.view.epoch,scene:m.view.scene},sample=d.delayQueries.find(x=>x.actor===s.actor&&x.scope.session===s.session&&x.scope.epoch===s.epoch&&x.t===req?.t&&x.target===target&&x.cue===cue(o)&&x.detail===(o.appearance.details??null));
 if(!sample)continue;const k=JSON.stringify(s);
 let p=models.get(k);if(!p){p={model:createOwnDelayedEffectMemory(s,(_,r)=>r),past:d.delayTraining.filter(x=>same(x.scope,s)),i:0};models.set(k,p);}
 while(p.i<p.past.length&&p.past[p.i].t<m.t){a.ok(p.model.receive(p.past[p.i].e));p.i++;}
 const needs=relevantNeeds(body.body),queries=needs.map(need=>{const q={...s,at:m.at,target,cue:cue(o),detail:o.appearance.details??null,motor:sample.action.type,need,sampledAt:prior.receipt.end.at,ingestionId:prior.receipt.result.ingestionId};return {q,result:p.model.query(q)}});
 const pending=queries.filter(x=>['before-earlier-observed-window','within-earlier-observed-window'].includes(x.result.reason));
 let reason='no-relevant-supported-pending-effect',options=[];
 if(pending.length){
  // Only existing near stationary-object inspect options, alternative
  // scores not tuned; no new wait or movement. Demonstration only.
  options=m.trace.choices.flatMap((c,i)=>{const z=m.view.objects.find(x=>x.id===c.action.targetId&&x.scene===s.scene&&x.motion==='still'&&x.count>0&&dist(x.position,m.view.position)<=80);
   return i>0&&i!==m.trace.sequence&&i!==m.trace.freeHand&&c.action.type==='inspect_object'&&z&&Number.isFinite(c.score)&&b.score-c.score>=0&&b.score-c.score<=1.5?[{i,action:c.action,score:c.score}]:[];});
  reason=options.length?'learned-pending-retention-opportunity':'no-existing-nondisturbing-option';
 }
 counts[reason]=(counts[reason]??0)+1;
 const later=d.chainReceipts.filter(x=>x.record.actor===s.actor&&x.record.session===s.session&&x.record.epoch===s.epoch&&x.record.ingestionId===prior.receipt.result.ingestionId&&x.t>m.t).map(x=>x.record);
 records.push({actor:s.actor,target,t:m.t,at:m.at,base:b,body:body.body,priorPaidSampleAt:prior.receipt.end.at,elapsed:m.at-prior.receipt.end.at,fixedWindowAlreadyElapsed:m.at-prior.receipt.end.at>=45,queries,options,reason,laterActualBodyEvidence:later});
}
const r={seed:d.site.ecologySeed,rawSha256:d.rawSha256,total:records.length,counts,records,limit:'Selection entirely prior-only; later actual evidence shown for analysis, not selection. No behavioral change. Retention can occupy capacity; compare effects, not just hold time.'};fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify({seed:r.seed,total:r.total,counts,eligible:records.filter(x=>x.reason==='learned-pending-retention-opportunity')},null,2));
