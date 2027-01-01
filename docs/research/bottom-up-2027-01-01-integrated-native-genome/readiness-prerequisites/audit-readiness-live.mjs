import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnReadinessMemory} from './own-readiness.mjs';import {ownMenuBatch} from './native-readiness-port.mjs';import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const [live,base]=process.argv.slice(2,4).map(x=>JSON.parse(fs.readFileSync(x))),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
let checks=0;const eq=(x,y,desc)=>{a.deepEqual(x,y,desc);checks++;};
for(const d of [live,base]){const ids=d.final.map(n=>n.discovery.changeMemory.worldId);a.ok(ids.every(x=>typeof x==='string'&&/^[0-9a-f-]{36}$/i.test(x)));eq(new Set(ids).size,1);for(const n of d.final)n.discovery.changeMemory.worldId='validated-world-instance';}
const fields=Object.keys(base);for(const k of fields)eq(live[k],base[k],k);
eq(live.proofDiagnostics.length,0);eq(live.ecologyValidation.accepted,true);
const scopes=new Map(),queries=[],procedures=[];
for(const m of live.menus){
 const actor=m.view.actor,previous=live.rows.findLast(x=>x.actorId===actor&&x.t<m.t&&x.row.token.epoch===m.view.epoch);
 if(!previous)continue;
 const scope={actor,session:previous.row.token.session,epoch:m.view.epoch,scene:m.view.scene},k=JSON.stringify(scope);
 if(!scopes.has(k))scopes.set(k,{model:createOwnReadinessMemory(scope,(_,x)=>ownMenuBatch(scope,x,DISCOVERY_RULES.reach)),seen:new Set()});
 const {model,seen}=scopes.get(k),batch=ownMenuBatch(scope,m,DISCOVERY_RULES.reach);if(!batch)continue;
 for(const r of batch.rows){
  const key=JSON.stringify([r.target,r.cue,batch.context,r.motor]);if(seen.has(key))continue;seen.add(key);
  const q={...scope,t:m.t,target:r.target,cue:r.cue,context:batch.context,motor:r.motor},prediction=model.predict(q);
  a.ok(prediction);eq(prediction.contextGuaranteed,false);
  queries.push({q,prediction,available:r.available});
 }
 const l=live.looseQueries.find(x=>x.actor===actor&&x.t===m.t&&x.session===scope.session);
 if(l)for(const o of l.options)for(const prior of o.prior){
  const own=live.looseRecords.find(x=>x.t<m.t&&x.record.actor===actor&&x.record.session===scope.session&&x.record.origin.source===prior.source&&x.record.origin.output===prior.output&&x.record.feedback.recognizedAt===prior.at)?.record;
  if(!own)continue;const q={...scope,t:m.t,target:'future-output:'+o.choice.action.targetId,cue:own.origin.outputCue,context:batch.context,motor:own.custody.motor};
  const p=model.predict(q);a.ok(p);eq(p.contextGuaranteed,false);procedures.push({q,source:o.choice.action.targetId,firstMotor:o.choice.action.type,prior:{source:prior.source,output:prior.output,at:prior.at},prediction:p,selected:l.selected===o.index});
 }
 eq(model.receive(m),batch.rows.length);
}
eq(live.readinessLive,queries,'all live forecasts exact');eq(live.readinessProcedures,procedures,'all live prospective procedure queries exact');
const stats={};
for(const x of queries){const k=x.q.actor+'/'+x.q.motor,s=stats[k]??={n:0,correct:0,wrong:0,abstain:0,baselineLoss:0,selectedLoss:0};s.n++;const y=Number(x.available),p=x.prediction;s.baselineLoss+=(p.baseline.p-y)**2;s.selectedLoss+=(p.selected-y)**2;if(p.tentative===null)s.abstain++;else if(p.tentative===y)s.correct++;else s.wrong++;}
for(const s of Object.values(stats)){s.baselineBrier=s.baselineLoss/s.n;s.selectedBrier=s.selectedLoss/s.n;delete s.baselineLoss;delete s.selectedLoss;}
const prop={total:procedures.length,blocked:procedures.filter(x=>x.prediction.tentative===0).length,available:procedures.filter(x=>x.prediction.tentative===1).length,abstain:procedures.filter(x=>x.prediction.tentative===null).length};
const out={checks,seed:live.site.ecologySeed,fields:fields.length,exact:fields,normalized:['final[*].discovery.changeMemory.worldId'],behaviorHash:hash(Object.fromEntries(fields.map(k=>[k,live[k]]))),queries:queries.length,queryHash:hash(queries),procedureQueries:prop,procedureHash:hash(procedures),stats};
fs.writeFileSync(process.argv[4],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
