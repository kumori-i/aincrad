// Independently reconstruct the actual native private events, verify receipt
// chain from raw rows, and replay the portable state and read-only decisions.
// Readiness uses only earlier menus. No hidden world state is model input.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {createPrivatePersonalPurpose} from '../../../dna/experimental/private-personal-purpose.mjs';
import {groupEpisodes} from './body-episode-groups.mjs';
import {createBodyChainMemory} from '../../../dna/experimental/body-chain-memory.mjs';
import {appraiseBodyPaths} from '../../../dna/experimental/body-relevance.mjs';
import {createOwnReadinessMemory} from '../../../dna/experimental/own-readiness.mjs';
import {ownMenuBatch} from './host/native-readiness-port.mjs';
const [out,file,host]=process.argv.slice(2),{bodyAllows}=await import('file://'+host+'/peer-cue.mjs'),d=JSON.parse(zlib.gunzipSync(fs.readFileSync(file))),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),cue=o=>JSON.stringify(['shape','color','texture'].map(k=>o.appearance?.[k])),detail=o=>o?.appearance?.details??null,byToken=new Map(),counts={},formations=[],queries=[],allBody=[],states=new Map();let checks=0;
function ok(v,msg){a.ok(v,msg);checks++}function eq(x,y,msg){a.deepEqual(x,y,msg);checks++}
for(const x of d.rows){const k=JSON.stringify(x.row.token);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(x);}
function verifyReceipt(r,t,actor){const rows=byToken.get(JSON.stringify(r.token))??[],request=rows.find(x=>x.row.kind==='request'),dispatch=rows.find(x=>x.row.kind==='dispatch-return'),c=rows.find(x=>x.t===t&&x.actorId===actor&&x.row.kind==='completion'&&x.row.eventId===r.eventId);
 ok(!!request&&!!dispatch&&!!c&&request.actorId===actor&&dispatch.actorId===actor&&dispatch.row.admitted===true&&dispatch.row.threw===false&&r.link==='exact-active-or-synchronous-request'&&same(dispatch.row.normalizedRequest,r.request)&&request.row.recordSequence<dispatch.row.recordSequence&&dispatch.row.recordSequence<r.recordSequence&&r.result.durationSeconds>0&&r.result.durationSeconds<=r.end.at-request.row.start.at+1e-8,'paid exact receipt');eq(c.row,r);return {request,dispatch,c};}
for(const x of d.chainReceipts){const r=x.record,c=d.contacts.find(c=>c.actorId===r.actor&&c.completion.token.session===r.session&&c.completion.token.epoch===r.epoch&&c.completion.eventId===r.firstEvent&&c.request.targetId===r.sourceTarget&&c.end.elapsed===r.acquiredAt&&c.start.scene===r.scene);
 const sample=d.metabolicReceipts.find(y=>y.actor===r.actor&&y.event===r.secondEvent&&y.receipt.token.session===r.session&&y.receipt.token.epoch===r.epoch&&y.request.targetId===r.outputTarget&&y.receipt.end.at===r.sampledAt&&y.receipt.result.ingestionId===r.ingestionId&&y.receipt.result.ok&&y.receipt.result.durationSeconds>0);
 const f=d.authenticBodyFeedback.find(y=>y.actor===r.actor&&y.epoch===r.epoch&&y.authentic&&y.feedback.id===r.feedbackId&&y.feedback.ingestionId===r.ingestionId&&y.feedback.actionId===r.secondEvent);
 ok(c&&sample&&f&&c.completion.result.ok&&c.completion.result.durationSeconds>0&&c.end.inventory.includes(r.outputTarget)&&['effect','hunger','thirst','energy','pain'].every(k=>f.feedback[k]===r[k]),'actual own bodily chain');
 verifyReceipt(c.completion,c.endTick,r.actor);verifyReceipt(sample.receipt,sample.t,r.actor);
 const src=c.start.objects.find(o=>o.id===r.sourceTarget),output=c.end.objects.find(o=>o.id===r.outputTarget);ok(src&&output&&cue(src)===r.sourceCue&&cue(output)===r.outputCue,'visible acquisition source and output');allBody.push({t:x.t,record:r,sourceDetail:detail(src),feedbackTick:f.t});
}
function prior(scope,t){return allBody.filter(x=>x.t<t&&x.feedbackTick<t&&['actor','session','epoch','scene'].every(k=>x.record[k]===scope[k])).map(({feedbackTick,...x})=>x);}
const firstScope=new Map();for(const x of d.rows){const k=JSON.stringify([x.actorId,x.row.token.session,x.row.token.epoch]);if(!firstScope.has(k))firstScope.set(k,x.t);}
function port(scope){
 const k=JSON.stringify(scope),previous=states.get(scope.actor);if(previous?.k===k)return previous;
 if(previous){previous.model.close();previous.readiness.close();}
 const model=createPrivatePersonalPurpose(scope,(_,kind,e)=>e.kind===kind?e:null),readiness=createOwnReadinessMemory(scope,(_,m)=>ownMenuBatch(scope,m,80));
 const p={k,scope,model,readiness};states.set(scope.actor,p);return p;
}
// Menus are posted after decision at their tick. Before dispatch/arrival at
// the same tick the model has already seen that menu; before the offer it has
// not. Readiness starts after native session capture establishes identity.
const schedule=[];
for(const m of d.menus){const req=d.rows.find(x=>x.actorId===m.view.actor&&x.t===m.t&&x.row.kind==='request'&&x.row.token.epoch===m.view.epoch);if(!req)continue;const scope={actor:m.view.actor,session:req.row.token.session,epoch:m.view.epoch,scene:m.view.scene},first=firstScope.get(JSON.stringify([scope.actor,scope.session,scope.epoch]));if(m.t>first)schedule.push({t:m.t,order:2,kind:'menu',scope,m});}
for(const e of d.personalEvents)schedule.push({t:e.t,order:e.kind==='decision'?1:3,kind:'event',e});
for(const e of d.personalOffers)schedule.push({t:e.t,order:0,kind:'offer',e});
schedule.sort((x,y)=>x.t-y.t||x.order-y.order);
for(const row of schedule){
 if(row.kind==='menu'){const p=port(row.scope),batch=ownMenuBatch(row.scope,row.m,80);if(batch)eq(p.readiness.receive(row.m),batch.rows.length,'prior own menu');continue;}
 if(row.kind==='event'){
  const x=row.e,e=x.e,s={actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene},p=port(s);eq(x.actor,s.actor);let z;
  if(x.kind==='arrival'){
   const m=d.moves.find(m=>m.entry.view.actor===s.actor&&m.entry.t===e.decisionTick&&m.endTick===e.t&&m.choice.origin?.objectId===e.target);
   ok(m&&m.outcome.reason==='reached'&&m.completion.result.ok&&m.completion.result.code==='ARRIVED','native arrival');
   const v=verifyReceipt(m.completion,m.endTick,s.actor);const seen=m.end.objects.find(o=>o.id===e.target&&o.scene===s.scene);const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);ok(seen&&seen.motion==='still'&&dist(seen.position,m.end.position)<=80&&m.completion.result.distance>0&&dist(seen.position,v.request.row.start.position)-dist(seen.position,m.end.position)>20,'actually approached visible target');eq(m.entry.at,e.startedAt);eq(m.end.elapsed,e.at);eq(v.request.t,e.decisionTick);eq(m.completion.result.durationSeconds,e.paid);eq(e.receipt,JSON.stringify([m.completion.token,m.completion.eventId]));
   const menu=d.menus.find(y=>y.t===e.decisionTick&&y.view.actor===s.actor);ok(menu&&menu.trace.selected===0&&menu.actualMatch&&menu.need==='understanding','ordinary actual base route');
   eq(e.action,m.choice.action);eq(e.actual,menu.actual);eq(e.before,m.entry.view.objects.find(o=>o.id===e.target));eq(e.after,m.end.objects.find(o=>o.id===e.target));eq(e.novel,!d.decisions.some(y=>y.actor===s.actor&&y.epoch===s.epoch&&y.t<e.decisionTick&&y.action?.targetId===e.target));
   eq(e.own,prior(s,e.decisionTick),'actual strictly prior own body evidence');
   z=p.model.form(e);if(z.reason==='retain-personal-purpose')formations.push({actor:s.actor,target:e.target,at:e.at,t:e.t,priorSources:[...new Set(z.intent.prior.map(x=>x.record.sourceTarget))],paidCare:null,retired:null,queries:[]});
  }else if(x.kind==='decision'){
   const v=d.decisions.find(y=>y.actor===s.actor&&y.epoch===s.epoch&&y.t===e.t);ok(v,'actual decision');eq(v.action,e.action);eq(v.at,e.at);eq(e.care,['food','rest','water','thermal','safety','survival'].includes(v.need));const g=p.model.inspect();z=p.model.record(e);
   if(g&&!p.model.inspect()){const f=formations.findLast(f=>f.actor===s.actor&&f.target===g.target&&f.t===g.formedTick);ok(f);f.retired={at:e.at,reason:z.reason,action:e.action};}
  }else if(x.kind==='care-completion'){
   const r=d.rows.find(y=>y.actorId===s.actor&&y.t===e.t&&y.row.kind==='completion'&&JSON.stringify([y.row.token,y.row.eventId])===e.receipt);ok(r&&r.row.result.ok,'actual completed care');const v=verifyReceipt(r.row,e.t,s.actor);eq(v.request.t,e.decisionTick);eq(v.request.row.start.at,e.startedAt);eq(r.row.end.at,e.at);eq(r.row.result.durationSeconds,e.paid);eq(r.row.request.type,e.action);z=p.model.care(e);
   if(z.reason==='care-completed-intention-retained'){const g=p.model.inspect(),f=formations.findLast(f=>f.actor===s.actor&&f.target===g.target&&f.t===g.formedTick);ok(f);f.paidCare={at:e.at,paid:e.paid,motor:e.action};}
  }else a.fail(x.kind);
  eq(z,x.z,'exact live state transition '+x.kind+' '+x.t);counts[z.reason]=(counts[z.reason]??0)+1;
 }else{
  const x=row.e,p=port(x.scope),q=x.args,m=d.menus.find(y=>y.t===q.t&&y.view.actor===q.actor),b=d.menuBodies.find(y=>y.t===q.t&&y.actor===q.actor);
  ok(m&&b&&m.actualMatch&&m.need==='understanding','actual optional menu');eq(q.view,m.view);eq(q.choices,m.trace.choices);eq(q.at,m.at);eq(q.sequence,m.trace.sequence);eq(q.freeHand,m.trace.freeHand);eq(q.body,b.body);eq(q.bodySafe,bodyAllows(b.body,b.lifecycle));eq(q.own,prior(x.scope,q.t));const g=p.model.inspect(),z=p.model.read(q,p.readiness);eq(z,x.result,'exact live query '+q.t);eq(m.trace.selected,x.selected);const f=formations.findLast(f=>f.actor===q.actor&&f.target===g?.target&&f.t===g.formedTick);ok(f);
  const frozen=p.model.inspect()?p.model.read({...q,own:prior(x.scope,g.formedTick)},p.readiness):null;
  const a0={actor:q.actor,t:q.t,at:q.at,target:g.target,reason:z.reason,body:q.body,appraisals:z.appraisals??[],incumbent:z.incumbent??null,frozenAtFormation:frozen?{reason:frozen.reason,appraisals:frozen.appraisals??[]}:null,selection:x.selected,base:q.choices[0],actual:m.actual};f.queries.push(a0);queries.push(a0);counts[z.reason]=(counts[z.reason]??0)+1;
  if(!p.model.inspect())f.retired={at:q.at,reason:z.reason};
 }
}
// A separate causal-free generalization diagnostic, using actual novel
// acquired and sampled sources, not invented alternative outcomes. Previous
// body knowledge as of the acquisition decision predicts conditional output
// pathways; only the later actual matching path can be scored.
const prospective={coarse:{chains:0,needs:0,conditionalPredictions:0,correct:0,notObservedOrAdverse:0,unmatchedPath:0,abstainedAxes:0},detail:{chains:0,needs:0,conditionalPredictions:0,correct:0,notObservedOrAdverse:0,unmatchedPath:0,abstainedAxes:0}},forecasts=[];
const episodes=groupEpisodes(allBody);
for(const x of episodes){
 const r=x.record,c=d.contacts.find(c=>c.actorId===r.actor&&c.completion.eventId===r.firstEvent&&c.completion.token.session===r.session&&c.completion.token.epoch===r.epoch);ok(c);
 const receipt=byToken.get(JSON.stringify(c.completion.token)).find(y=>y.row.kind==='request'),dec=d.goalSnapshots.find(y=>y.actor===r.actor&&y.epoch===r.epoch&&y.scene===r.scene&&y.t===receipt.t&&y.phase==='decision'&&same(y.action,c.request));if(!dec)continue;
 const earlier=prior(r,receipt.t).filter(y=>y.record.recognizedAt<dec.at);
 if(earlier.some(y=>y.record.sourceTarget===r.sourceTarget))continue;
 const actual={actor:r.actor,source:r.sourceTarget,motor:r.firstMotor,t:receipt.t,at:dec.at,sourceDetail:x.sourceDetail,actualOutput:r.outputCue,secondMotor:r.secondMotor,feedback:x.actual,forecasts:{}};
 for(const kind of ['coarse','detail']){
  const stats=prospective[kind],memory=createBodyChainMemory(r.actor,r.session,r.epoch,(_,y)=>y);
  for(const y of earlier.filter(y=>kind==='coarse'||y.sourceDetail===x.sourceDetail))memory.receive(y.record);
  const expectation=memory.expect({actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene,sourceTarget:r.sourceTarget,sourceCue:r.sourceCue,firstMotor:r.firstMotor,at:dec.at});memory.close();
  const p=appraiseBodyPaths(expectation,dec.body),needs=p.needs,chosen=p.support.filter(y=>y.outputCue===r.outputCue&&y.secondMotor===r.secondMotor),known=new Set(p.support.map(y=>y.need)),aligned=new Set(chosen.map(y=>y.need));stats.chains++;stats.needs+=needs.length;
  for(const need of needs){if(!p.eligible||!known.has(need))stats.abstainedAxes++;else if(!aligned.has(need))stats.unmatchedPath++;else {stats.conditionalPredictions++;if(x.actual.positive[need]&&!x.actual.adverse)stats.correct++;else stats.notObservedOrAdverse++;}}
  actual.forecasts[kind]={needs,eligible:p.eligible,conditional:[...known],matchingActualPath:[...aligned],adverse:p.adverse};
 }
 forecasts.push(actual);
}
for(const x of Object.values(prospective))eq(x.needs,x.conditionalPredictions+x.unmatchedPath+x.abstainedAxes,'complete prediction coverage');
eq(d.proofDiagnostics,[],'native proof diagnostics');const report={seed:d.site.ecologySeed,seconds:d.seconds,arm:d.personalArm,rawSha256:d.rawSha256,checks,verifiedBodyChains:allBody.length,uniqueIngestions:episodes.length,multiFeedbackIngestions:episodes.filter(x=>x.episodeRows.length>1).length,prospectiveBodyPurpose:prospective,bodyPurposeForecasts:forecasts,arrivals:d.personalEvents.filter(x=>x.kind==='arrival').length,formations,queries,counts,actualChoices:d.personalDecisions.length};fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({seed:report.seed,seconds:report.seconds,checks,body:allBody.length,prospectiveBodyPurpose:prospective,arrivals:report.arrivals,formations:formations.length,paidCare:formations.filter(x=>x.paidCare).length,queries:queries.length,counts},null,2));
