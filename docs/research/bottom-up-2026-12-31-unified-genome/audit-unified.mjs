import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest,outcomes} from './native-prediction-port.mjs';import {attestRoute} from './native-route-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const panel=read('unified-panel.json'),sites=[];let checks=0;
const arrays=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries','intentionEvents'];
const normalize=x=>x.map(n=>{const y=structuredClone(n);a.match(y.discovery.changeMemory.worldId,/^[0-9a-f-]{36}$/);y.discovery.changeMemory.worldId='fresh-world-uuid';return y;});
function outcome(j,p){
 const pick=p.actual,c=j.contacts.find(c=>c.actorId===p.actor&&c.t===p.t);
 if(c){a.deepEqual(c.request,pick);checks++;const r=attest(p.actor,c);return {effect:r?.effect??'unknown-contact',code:c.completion.result.code,paid:c.completion.result.durationSeconds,event:c.completion.eventId,endTick:c.endTick};}
 const rows=j.rows.filter(x=>x.actorId===p.actor),begin=rows.find(x=>x.t===p.t&&x.row.kind==='request');
 if(!begin)return {effect:'no-request'};
 const linked=rows.filter(x=>JSON.stringify(x.row.token)===JSON.stringify(begin.row.token)),dispatch=linked.find(x=>x.row.kind==='dispatch-return'),completion=linked.find(x=>x.row.kind==='completion');
 if(!dispatch||!completion)return {effect:'censored',admitted:dispatch?.row.admitted??false};
 a.deepEqual(dispatch.row.normalizedRequest,pick);
 if(dispatch.row.admitted){a.deepEqual(completion.row.request,pick);checks++}
 checks++;
 if(pick.type==='move'){const r=attestRoute(p.actor,{begin:begin.row,dispatch:dispatch.row,completion:completion.row});const route=j.moves.find(m=>m.entry.t===p.t&&m.entry.view.actor===p.actor);return {effect:r?.effect??'unknown-route',code:completion.row.result.code,paid:completion.row.result.durationSeconds,observedRoute:route?.outcome??null};}
 if(pick.type==='sample'&&completion.row.result.code==='SWALLOWED'){
  a(dispatch.row.admitted&&!dispatch.row.threw&&completion.row.link==='exact-active-or-synchronous-request'&&completion.row.result.ok===true&&completion.row.result.durationSeconds>0);checks++;
  const feedback=j.chainReceipts.filter(x=>x.record.actor===p.actor&&x.record.secondEvent===completion.row.eventId&&x.record.ingestionId===completion.row.result.ingestionId);
  return {effect:'swallowed',code:completion.row.result.code,paid:completion.row.result.durationSeconds,event:completion.row.eventId,feedback:feedback.map(x=>x.record)};
 }
 return {effect:'other-or-unknown',code:completion.row.result.code,paid:completion.row.result.durationSeconds};
}
function stats(j){
 const counts={},byActor={},choices=[],forecastGroups={};
 for(const c of j.contacts){const r=attest(c.actorId,c);inc(counts,'contact:'+ (r?.effect??'unknown'));}
 for(const p of j.proposals){const actor=byActor[p.actor]??(byActor[p.actor]={});inc(counts,'proposal:'+p.proposal.kind);inc(actor,p.proposal.kind);
  const actual=p.selected===p.proposal.index;
  const r=outcome(j,p);if(actual){inc(counts,'activated:'+p.proposal.kind);inc(counts,'activatedOutcome:'+r.effect);}
  choices.push({t:p.t,actor:p.actor,kind:p.proposal.kind,assemblyModule:p.proposal.assemblyModule,coeligible:p.proposal.coeligible,base:p.base.action,proposed:p.proposal.choice.action,actual:p.actual,activated:actual,outcome:r});
 }
 for(const f of j.forecasts){const c=j.contacts.find(c=>JSON.stringify(c.completion.token)===JSON.stringify(f.token));const r=c?attest(f.actorId,c):null;
  if(!r){inc(counts,'unknownForecast');continue;}
  const ix=outcomes.indexOf(r.effect),h=f.prediction.hierarchical.probabilities[ix],m=f.prediction.motor.probabilities[ix];a(h>0&&m>0);checks++;
  for(const key of ['all',f.t<=28800?'firstHalf':'secondHalf',f.actorId]){const g=forecastGroups[key]??(forecastGroups[key]={n:0,hLoss:0,motorLoss:0});g.n++;g.hLoss-=Math.log(h);g.motorLoss-=Math.log(m);}
 }
 for(const x of Object.values(forecastGroups)){x.hLoss/=x.n;x.motorLoss/=x.n;}
 return {menus:j.menus.length,contacts:j.contacts.length,forecasts:j.forecasts.length,peerMotionHypotheses:j.hypotheses.length,peerStateHypotheses:j.stateHypotheses.length,liveBodyFeedback:j.chainReceipts.length,intentionsFormed:j.intentionEvents.length,counts,byActor,forecastGroups,choices,learnerStats:j.learnerStats,chainStats:Object.fromEntries(Object.entries(j.chainStats).map(([k,v])=>[k,v.stats])),hash:hash({decisions:j.decisions,contacts:j.contacts,rows:j.rows,menus:j.menus,chainReceipts:j.chainReceipts})};
}
for(let i=0;i<panel.length;i++){
 const ap='unified-unified-active-'+i+'.json',wp='unified-unified-shadow-'+i+'.json';
 if(!fs.existsSync(ap)||!fs.existsSync(wp)){sites.push({i,status:'not-yet-run'});continue;}
 const active=read(ap),shadow=read(wp);a.deepEqual(active.site,panel[i]);a.deepEqual(shadow.site,panel[i]);a.equal(active.seconds,960);a.equal(shadow.seconds,960);a.equal(active.proofDiagnostics.length,0);a.equal(shadow.proofDiagnostics.length,0);checks+=6;
 const p=active.proposals[0];let first=null;
 if(!p){
  for(const k of arrays){a.deepEqual(active[k],shadow[k],k);checks++}
  a.deepEqual(active.contacts,shadow.contacts);a.deepEqual(active.hypotheses,shadow.hypotheses);a.deepEqual(normalize(active.final),normalize(shadow.final));checks+=3;
 }else{
  for(const k of arrays){a.deepEqual(active[k].filter(x=>x.t<p.t),shadow[k].filter(x=>x.t<p.t),k);checks++}
  a.deepEqual(active.contacts.filter(c=>c.endTick<p.t),shadow.contacts.filter(c=>c.endTick<p.t));a.deepEqual(active.hypotheses.filter(c=>c.q.t<p.t),shadow.hypotheses.filter(c=>c.q.t<p.t));checks+=2;
  const w=shadow.proposals.find(w=>w.t===p.t&&w.actor===p.actor);
  a(w);a.deepEqual(w.proposal,p.proposal);a.deepEqual(w.prior,p.prior);a.deepEqual(w.priorOutcomes,p.priorOutcomes);a.equal(p.selected,p.proposal.index);a.equal(w.selected,0);checks+=6;
  const a0=active.menus.find(m=>m.t===p.t&&m.view.actor===p.actor),w0=shadow.menus.find(m=>m.t===p.t&&m.view.actor===p.actor);
  a(a0&&w0);a.deepEqual(a0.view,w0.view);a.deepEqual(a0.trace.choices,w0.trace.choices);a(a0.actualMatch&&w0.actualMatch);checks+=4;
  first={t:p.t,actor:p.actor,kind:p.proposal.kind,assemblyModule:p.proposal.assemblyModule,coeligible:p.proposal.coeligible,base:p.base.action,choice:p.proposal.choice.action,active:outcome(active,p),withheld:outcome(shadow,w)};
 }
 sites.push({i,status:p?'first-divergence-verified':'no-proposal',first,active:stats(active),shadow:stats(shadow)});
}
const result={checks,sites};fs.writeFileSync('unified-results.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({checks,sites:sites.map(x=>({i:x.i,status:x.status,first:x.first,active:x.active?{menus:x.active.menus,counts:x.active.counts,forecastGroups:x.active.forecastGroups,peerMotion:x.active.peerMotionHypotheses,peerState:x.active.peerStateHypotheses,bodyFeedback:x.active.liveBodyFeedback,intentions:x.active.intentionsFormed}:null,shadow:x.shadow?{menus:x.shadow.menus,counts:x.shadow.counts,forecastGroups:x.shadow.forecastGroups,peerMotion:x.shadow.peerMotionHypotheses,peerState:x.shadow.peerStateHypotheses,bodyFeedback:x.shadow.liveBodyFeedback,intentions:x.shadow.intentionsFormed}:null}))},null,2));
