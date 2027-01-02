// Prospective diagnostic for the NEXT policy test; no actual choice altered.
// Include all live timing queries, not just earlier samples with eventual
// positive effects. Keep later consequences separate from eligibility.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {relevantNeeds} from '../../../../dna/experimental/body-relevance.mjs';
const [out,path,host]=process.argv.slice(2),d=JSON.parse(zlib.gunzipSync(fs.readFileSync(path))),{bodyAllows}=await import('file://'+host+'/peer-cue.mjs'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),counts={},records=[];
for(const x of d.delayQueries){
 const wanted=relevantNeeds(x.body),pending=x.forecasts.filter(f=>wanted.includes(f.q.need)&&f.pendingQuery&&['before-earlier-observed-window','within-earlier-observed-window'].includes(f.pending?.reason));
 if(!pending.length)continue;const dec=d.decisions.find(y=>y.actor===x.actor&&y.epoch===x.scope.epoch&&y.t===x.t),m=d.menus.find(y=>y.view.actor===x.actor&&y.t===x.t),b=d.menuBodies.find(y=>y.actor===x.actor&&y.t===x.t);a.ok(dec&&same(dec.action,x.action));
 let reason='ordinary-opportunity',alternatives=[];
 if(dec.need!=='understanding'||!m||!b||!m.actualMatch||m.trace.selected!==0)reason='native-care-or-no-optional-menu';
 else if(!bodyAllows(b.body,b.lifecycle))reason='preserve-current-bodily-priority';
 else if(m.trace.selected===m.trace.sequence||m.trace.selected===m.trace.freeHand)reason='protected-rank';
 else{
  // Existing visible near stationary-object contact options only; no new
  // motor, route, wait instruction, or inference from hidden world state.
  // Report existing menu and earlier personal paid practice; a future
  // causal test must still attest actual payment and bodily outcome.
  const base=m.trace.choices[0],previous=d.contacts.filter(c=>c.actorId===x.actor&&c.completion.token.session===x.scope.session&&c.completion.token.epoch===x.scope.epoch&&c.end.scene===x.scope.scene&&c.endTick<x.t&&c.completion.result.ok&&c.completion.result.durationSeconds>0);
  alternatives=m.trace.choices.flatMap((c,index)=>{
   const o=m.view.objects.find(y=>y.id===c.action?.targetId&&y.scene===x.scope.scene&&y.motion==='still'&&y.count>0&&dist(y.position,m.view.position)<=80&&!m.view.inventory.includes(y.id));
   if(!o||index===0||index===m.trace.sequence||index===m.trace.freeHand||c.action.targetId===x.target||!Number.isFinite(c.score)||base.score-c.score<0||base.score-c.score>1.5)return [];
   const history=previous.filter(p=>p.request.type===c.action.type&&p.request.targetId!==o.id&&p.start.objects.some(z=>z.id===p.request.targetId&&z.appearance.shape===o.appearance.shape&&z.appearance.color===o.appearance.color&&z.appearance.texture===o.appearance.texture));
   return history.length?[{index,choice:c,earlierPaid:history.length}]:[];
  });
  if(!alternatives.length)reason='no-supported-existing-alternative';
 }
 counts[reason]=(counts[reason]??0)+1;
 const future=pending.map(f=>({need:f.q.need,ingestion:f.pendingQuery.ingestionId,knownWindow:{earliest:f.pending.forecast.earliest,latest:f.pending.forecast.latest},elapsed:f.pending.elapsed,laterActualFeedback:d.chainReceipts.filter(y=>y.record.actor===x.actor&&y.record.session===x.scope.session&&y.record.epoch===x.scope.epoch&&y.record.ingestionId===f.pendingQuery.ingestionId&&y.t>x.t).map(y=>({at:y.record.recognizedAt,effect:y.record.effect,hunger:y.record.hunger,thirst:y.record.thirst,energy:y.record.energy,pain:y.record.pain}))}));
 records.push({actor:x.actor,t:x.t,at:x.at,target:x.target,reason,nativeNeed:dec.need,body:x.body,alternatives,pending:future});
}
const z={seed:d.site.ecologySeed,rawSha256:d.rawSha256,counts,total:records.length,records,limit:'No inference that an earlier dose is sufficient; later actual records are not selection inputs. No action influence.'};fs.writeFileSync(out,JSON.stringify(z,null,2)+'\n');console.log(JSON.stringify({seed:z.seed,total:z.total,counts,eligible:records.filter(x=>x.reason==='ordinary-opportunity')},null,2));
