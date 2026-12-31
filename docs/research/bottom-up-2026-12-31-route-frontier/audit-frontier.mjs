import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attestRoute} from './native-route-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const original=read('../native-body-live/fresh-intent-withheld-0.json'),withheld=read('fresh-frontier-withheld-0.json'),active=read('fresh-frontier-active-0.json'),cutoff=10800;let checks=0;
const arrays=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries','proposals','intentionEvents'];
a.equal(withheld.seconds,180);a.equal(active.seconds,180);a.deepEqual(withheld.site,original.site);a.deepEqual(active.site,original.site);checks+=4;
for(const k of arrays){a.deepEqual(withheld[k],original[k].filter(x=>x.t<=cutoff),k);checks++}
a.deepEqual(withheld.contacts,original.contacts.filter(c=>c.endTick<=cutoff));
a.deepEqual(withheld.hypotheses,original.hypotheses.filter(c=>c.q.t<=cutoff));checks+=2;
function summarize(j){
 const counts={},byActor={},proposals=[];
 for(const m of j.frontierMenus){
  const stat=byActor[m.actor]??(byActor[m.actor]={});for(const o of [counts,stat]){inc(o,'menus');inc(o,'reason:'+m.proposal.reason);if(m.proposal.assessments?.[0]?.expectation?.warning)inc(o,'incumbentWarned');if(m.selected!==0)inc(o,'selectedAlternative');if(m.selected!==0&&m.actualMatch)inc(o,'actualAlternative');if(!m.actualMatch)inc(o,'recoveryOrOtherOverride')}
  if(m.proposal.reason==='eligible'){
   const q=m.proposal.assessments[0].expectation,z=m.proposal.assessments[m.proposal.index];
   a(q.warning&&q.supports.length>=2&&!z.expectation.warning&&z.gap>=0&&z.gap<=1.5);checks++;
   for(const x of q.supports){const r=j.routeFeedback.find(r=>r.actor===m.actor&&r.outcome.event===x.event&&r.outcome.session===m.scope.session&&r.outcome.epoch===m.epoch);a(r&&r.t<m.t&&r.outcome.at<m.at&&r.outcome.effect==='blocked');checks++}
   proposals.push({t:m.t,actor:m.actor,position:m.position,selected:m.selected,actualMatch:m.actualMatch,incumbent:m.choices[0],alternative:m.choices[m.proposal.index],actual:m.actual,warning:q});
  }
 }
 const outcomes={};
 for(const x of j.rows.filter(x=>x.row.kind==='completion')){const k=x.row.request.type+':'+x.row.result.code;inc(outcomes,k)}
 const needs={};for(const d of j.decisions)inc(needs,d.actor+':'+d.need);
 return {counts,byActor,outcomes,needs,proposals,routeRecordCount:j.routeFeedback.length,optionalMenus:j.menus.length,hash:hash({decisions:j.decisions,rows:j.rows,menus:j.menus,frontierMenus:j.frontierMenus})};
}
const p=active.frontierMenus.find(m=>m.selected!==0&&m.actualMatch);let first=null;
function exactOutcome(j,at,actor){
 const rows=j.rows.filter(x=>x.actorId===actor),b=rows.find(x=>x.t===at&&x.row.kind==='request');
 if(!b)return {effect:'no-request'};
 const rs=rows.filter(x=>JSON.stringify(x.row.token)===JSON.stringify(b.row.token)),dis=rs.find(x=>x.row.kind==='dispatch-return'),c=rs.find(x=>x.row.kind==='completion');
 if(!dis||!c)return {effect:'unresolved',admitted:dis?.row.admitted??false,request:dis?.row.normalizedRequest??null};
 const outcome=attestRoute(actor,{begin:b.row,dispatch:dis.row,completion:c.row});
 const native=j.final.find(n=>n.id===actor)?.experience.find(e=>e.id===c.row.eventId);
 let blockedWaypoint=null;
 if(outcome?.effect==='blocked'&&native){
  a.equal(native.type,'action');a.equal(native.at,c.row.end.at);a.deepEqual(native.details.action,c.row.request);a.equal(native.details.result.code,c.row.result.code);
  a.deepEqual(native.details.startPosition,b.row.start.position);a.deepEqual(native.details.position,c.row.end.position);a.equal(native.details.result.durationSeconds,c.row.result.durationSeconds);checks+=7;
  if(Number.isFinite(native.details.result.blockedTarget?.x)&&Number.isFinite(native.details.result.blockedTarget?.y))blockedWaypoint=native.details.result.blockedTarget;
 }
 return {effect:outcome?.effect??'unknown',code:c.row.result.code,paid:c.row.result.durationSeconds,completionTick:c.t,request:c.row.request,origin:b.row.start.position,end:c.row.end.position,blockedWaypoint};
}
if(p){
 for(const k of arrays){a.deepEqual(active[k].filter(x=>x.t<p.t),withheld[k].filter(x=>x.t<p.t),k);checks++}
 a.deepEqual(active.contacts.filter(c=>c.endTick<p.t),withheld.contacts.filter(c=>c.endTick<p.t));checks++;
 a.deepEqual(active.hypotheses.filter(c=>c.q.t<p.t),withheld.hypotheses.filter(c=>c.q.t<p.t));checks++;
 const b=withheld.frontierMenus.find(m=>m.actor===p.actor&&m.t===p.t);
 a(b&&b.actualMatch&&b.selected===0);a.deepEqual(b.choices,p.choices);a.deepEqual(b.position,p.position);a.deepEqual(b.body,p.body);a.deepEqual(b.proposal,p.proposal);checks+=5;
 first={t:p.t,actor:p.actor,body:p.body,incumbent:p.choices[0],alternative:p.choices[p.selected],warning:p.proposal.assessments[0].expectation,active:exactOutcome(active,p.t,p.actor),withheld:exactOutcome(withheld,p.t,p.actor)};
}else {
 for(const k of arrays){a.deepEqual(active[k],withheld[k],k);checks++}
 a.deepEqual(active.contacts,withheld.contacts);a.deepEqual(active.hypotheses,withheld.hypotheses);checks+=2;
}
const s={checks:0,withheldPrefixExact:true,first,active:summarize(active),withheld:summarize(withheld)};s.checks=checks;fs.writeFileSync('frontier-results.json',JSON.stringify(s,null,2)+'\n');console.log(JSON.stringify({checks:s.checks,first,active:s.active.counts,withheld:s.withheld.counts,outcomes:[s.active.outcomes,s.withheld.outcomes],needs:[s.active.needs,s.withheld.needs]},null,2));
