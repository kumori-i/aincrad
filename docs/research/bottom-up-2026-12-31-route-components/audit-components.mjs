import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attestRoute} from './native-route-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const original=read('../native-body-live/fresh-intent-withheld-0.json'),withheld=read('fresh-component-withheld-0.json'),active=read('fresh-component-active-0.json'),cutoff=21600;let checks=0;
const arrays=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries','proposals','intentionEvents'];
a.equal(withheld.seconds,360);a.equal(active.seconds,360);a.deepEqual(withheld.site,original.site);a.deepEqual(active.site,original.site);checks+=4;
for(const k of arrays){a.deepEqual(withheld[k],original[k].filter(x=>x.t<=cutoff),k);checks++}
a.deepEqual(withheld.contacts,original.contacts.filter(c=>c.endTick<=cutoff));a.deepEqual(withheld.hypotheses,original.hypotheses.filter(c=>c.q.t<=cutoff));checks+=2;
function summarize(j){
 const counts={},byActor={},proposals=[],componentCounts={},diagnostics={},keys=new Map();
 for(const r of j.routeFeedback)for(const c of r.outcome.components){inc(componentCounts,c.effect);const k=JSON.stringify([r.actor,c.phase,c.from,c.to]);const x=keys.get(k)??{passed:0,blocked:0};inc(x,c.effect);keys.set(k,x);}
 const distinct={exactComponents:keys.size,uniqueBlocked:[...keys.values()].filter(x=>x.blocked>0).length,repeatedBlocked:[...keys.values()].filter(x=>x.blocked>=2).length,repeatedBlockedWithPass:[...keys.values()].filter(x=>x.blocked>=2&&x.passed>0).length};
 for(const d of j.routePlanDiagnostics)inc(diagnostics,d.reason+':'+(d.code??''));
 for(const m of j.frontierMenus){
  const stat=byActor[m.actor]??(byActor[m.actor]={});
  for(const o of [counts,stat]){inc(o,'menus');inc(o,'reason:'+m.proposal.reason);if(m.proposal.assessments?.[0]?.expectation?.warning)inc(o,'incumbentWarned');if(m.selected!==0)inc(o,'selectedAlternative');if(m.actualMatch){inc(o,m.planMatch?'actualPlannedPath':'actualPathUnknownOrDifferent');if(m.selected!==0)inc(o,'actualAlternative');}else inc(o,'recoveryOrOtherOverride')}
  const q=m.proposal.assessments?.[0]?.expectation,z=m.proposal.assessments?.[m.proposal.index];
  if(q?.warning)for(const c of q.components.filter(c=>c.warning)){
   a(c.supports.length>=2);checks++;
   for(const x of c.supports){const r=j.routeFeedback.find(r=>r.actor===m.actor&&r.outcome.event===x.event&&r.outcome.session===m.scope.session&&r.outcome.epoch===m.epoch);a(r&&r.t<m.t&&r.outcome.at<m.at&&r.outcome.components.some(s=>JSON.stringify(s)===JSON.stringify(x.component)&&s.effect==='blocked'));checks++}
  }
  if(m.proposal.reason==='eligible'){
   a(q.warning&&!z.expectation.warning&&z.gap>=0&&z.gap<=1.5);checks++;
   proposals.push({t:m.t,actor:m.actor,selected:m.selected,actualMatch:m.actualMatch,planMatch:m.planMatch??null,incumbent:m.choices[0],alternative:m.choices[m.proposal.index],actual:m.actual,warning:q.components.filter(c=>c.warning)});
  }
 }
 const outcomes={};for(const x of j.rows.filter(x=>x.row.kind==='completion'))inc(outcomes,x.row.request.type+':'+x.row.result.code);
 const needs={};for(const d of j.decisions)inc(needs,d.actor+':'+d.need);
 return {counts,byActor,componentCounts,distinct,diagnostics,outcomes,needs,proposals,routeRecordCount:j.routeFeedback.length,optionalMenus:j.menus.length,hash:hash({decisions:j.decisions,rows:j.rows,menus:j.menus,frontierMenus:j.frontierMenus,routeFeedback:j.routeFeedback})};
}
const p=active.frontierMenus.find(m=>m.selected!==0&&m.actualMatch);let first=null;
function actualOutcome(j,m){
 const rows=j.rows.filter(x=>x.actorId===m.actor),b=rows.find(x=>x.t===m.t&&x.row.kind==='request');if(!b)return {effect:'no-request'};
 const rs=rows.filter(x=>JSON.stringify(x.row.token)===JSON.stringify(b.row.token)),d=rs.find(x=>x.row.kind==='dispatch-return'),c=rs.find(x=>x.row.kind==='completion');
 if(!d||!c)return {effect:'unresolved',admitted:d?.row.admitted??false};
 const typed=attestRoute(m.actor,{begin:b.row,dispatch:d.row,completion:c.row});
 const feedback=j.routeFeedback.find(r=>r.actor===m.actor&&r.outcome.event===c.row.eventId);
 if(feedback&&m.planMatch){a.deepEqual(feedback.plan,m.choices[m.selected].outPath);checks++}
 return {effect:typed?.effect??'unknown',code:c.row.result.code,paid:c.row.result.durationSeconds,completionTick:c.t,request:c.row.request,origin:b.row.start.position,end:c.row.end.position,planMatch:m.planMatch??null,actualPath:m.actualPath??null,components:feedback?.outcome.components??null,blocked:feedback?.outcome.components.find(x=>x.effect==='blocked')??null};
}
if(p){
 for(const k of arrays){a.deepEqual(active[k].filter(x=>x.t<p.t),withheld[k].filter(x=>x.t<p.t),k);checks++}
 a.deepEqual(active.contacts.filter(c=>c.endTick<p.t),withheld.contacts.filter(c=>c.endTick<p.t));a.deepEqual(active.hypotheses.filter(c=>c.q.t<p.t),withheld.hypotheses.filter(c=>c.q.t<p.t));checks+=2;
 const b=withheld.frontierMenus.find(m=>m.actor===p.actor&&m.t===p.t);a(b&&b.actualMatch&&b.selected===0);a.deepEqual(b.choices,p.choices);a.deepEqual(b.position,p.position);a.deepEqual(b.body,p.body);a.deepEqual(b.proposal,p.proposal);checks+=5;
 first={t:p.t,actor:p.actor,body:p.body,incumbent:p.choices[0],alternative:p.choices[p.selected],warning:p.proposal.assessments[0].expectation.components.filter(c=>c.warning),active:actualOutcome(active,p),withheld:actualOutcome(withheld,b)};
}else{
 for(const k of arrays){a.deepEqual(active[k],withheld[k],k);checks++}
 a.deepEqual(active.contacts,withheld.contacts);a.deepEqual(active.hypotheses,withheld.hypotheses);a.deepEqual(active.routeFeedback,withheld.routeFeedback);a.deepEqual(active.frontierMenus,withheld.frontierMenus);a.deepEqual(active.routePlanDiagnostics,withheld.routePlanDiagnostics);checks+=5;
}
const r={checks:0,withheldPrefixExact:true,first,active:summarize(active),withheld:summarize(withheld)};r.checks=checks;fs.writeFileSync('component-results.json',JSON.stringify(r,null,2)+'\n');
console.log(JSON.stringify({checks:r.checks,first,active:r.active.counts,withheld:r.withheld.counts,componentCounts:[r.active.componentCounts,r.withheld.componentCounts],distinct:[r.active.distinct,r.withheld.distinct],diagnostics:[r.active.diagnostics,r.withheld.diagnostics],outcomes:[r.active.outcomes,r.withheld.outcomes],needs:[r.active.needs,r.withheld.needs]},null,2));
