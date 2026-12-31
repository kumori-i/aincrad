import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {classifyTypedOutcome} from './typed-outcome.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const panel=read('fresh-panel.json'),results=[];let checks=0;
const arr=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries'];
const normalized=x=>x.map(n=>{const r=structuredClone(n);a.match(r.discovery.changeMemory.worldId,/^[0-9a-f-]{36}$/);r.discovery.changeMemory.worldId='fresh-world-uuid';return r;});
function physical(j){return hash({contacts:j.contacts,decisions:j.decisions,menus:j.menus,chainReceipts:j.chainReceipts})}
function summary(j){
 return {menus:j.menus.length,contacts:j.contacts.length,ownFeedback:j.chainReceipts.length,bodyQueryCount:j.chainQueries.length,supportedBodyQueries:j.chainQueries.filter(q=>q.supported).length,formed:j.intentionEvents,proposals:j.proposals.map(p=>({t:p.t,actor:p.actor,kind:p.proposal.kind,base:p.base.action,choice:p.proposal.choice.action,assessment:p.proposal.assessment})),hash:physical(j)};
}
function endpoints(j,actor,target,t){
 const n=j.final.find(n=>n.id===actor);
 const samples=j.rows.filter(x=>x.actorId===actor&&x.t>=t&&x.row.kind==='completion'&&x.row.request.targetId===target&&x.row.request.type==='sample'&&x.row.result.code==='SWALLOWED').map(x=>{
  const rs=j.rows.filter(r=>r.actorId===actor&&JSON.stringify(r.row.token)===JSON.stringify(x.row.token)),begin=rs.filter(r=>r.row.kind==='request'),dispatch=rs.filter(r=>r.row.kind==='dispatch-return');
  a.equal(begin.length,1);a.equal(dispatch.length,1);a(dispatch[0].row.admitted&&!dispatch[0].row.threw&&x.row.result.ok===true&&x.row.result.durationSeconds>0&&x.row.end.at>begin[0].row.start.at);
  a.equal(x.row.link,'exact-active-or-synchronous-request');a.deepEqual(dispatch[0].row.normalizedRequest,x.row.request);checks+=5;
  return {t:x.t,at:x.row.end.at,event:x.row.eventId,ingestionId:x.row.result.ingestionId,paid:x.row.result.durationSeconds};
 });
 const feedback=n.discovery.effects.filter(r=>r.objectId===target&&samples.some(s=>s.event===r.actionId&&s.ingestionId===r.ingestionId&&s.at<r.at)).flatMap(r=>{
  const ev=n.experience.find(x=>x.id===r.proofEventId),{proofEventId,...f}=r;if(!ev)return [];
  a(ev.type==='condition'&&ev.details.code==='DISCOVERY_EFFECT'&&ev.at===r.at);a.deepEqual(ev.details.feedback,f);a.equal(r.source,'experienced');checks+=3;return [r];
 });
 const chains=j.chainReceipts.filter(x=>x.record.actor===actor&&x.record.outputTarget===target&&samples.some(s=>s.event===x.record.secondEvent&&s.ingestionId===x.record.ingestionId)).map(x=>({t:x.t,...x.record}));
 return {samples,feedback,chains};
}
for(let i=0;i<panel.length;i++){
 const ap='fresh-intent-active-'+i+'.json',wp='fresh-intent-withheld-'+i+'.json';
 if(!fs.existsSync(ap)||!fs.existsSync(wp)){results.push({i,status:'not-yet-run'});continue;}
 const active=read(ap),withheld=read(wp);a.deepEqual(active.site,panel[i]);a.deepEqual(withheld.site,panel[i]);a.equal(active.seconds,960);a.equal(withheld.seconds,960);a.equal(active.proofDiagnostics.length,0);a.equal(withheld.proofDiagnostics.length,0);checks+=6;
 const p=active.proposals.find(p=>p.proposal.kind==='intention');let status,comparison=null;
 if(!p){
  for(const k of [...arr,'site','seconds','contacts','moves','proofDiagnostics','hypotheses','proposals','chainEnded','chainStats','learnerStats','intentionEvents']){a.deepEqual(active[k],withheld[k],k);checks++}
  a.deepEqual(normalized(active.final),normalized(withheld.final));checks++;
  status='no-intention-use';
 }else{
  for(const k of arr){a.deepEqual(active[k].filter(x=>x.t<p.t),withheld[k].filter(x=>x.t<p.t),k);checks++}
  a.deepEqual(active.contacts.filter(x=>x.endTick<p.t),withheld.contacts.filter(x=>x.endTick<p.t));checks++;
  a.deepEqual(active.hypotheses.filter(x=>x.q.t<p.t),withheld.hypotheses.filter(x=>x.q.t<p.t));checks++;
  const b=withheld.menus.find(m=>m.t===p.t&&m.view.actor===p.actor),m=active.menus.find(m=>m.t===p.t&&m.view.actor===p.actor);
  a(b&&m);a.deepEqual(b.trace.choices,m.trace.choices);a.deepEqual(b.view,m.view);a.equal(b.trace.selected,0);a.equal(m.trace.selected,p.proposal.index);a(m.actualMatch);a.deepEqual(m.actual,p.proposal.choice.action);checks+=7;
  const intent=p.proposal.intent;
  a(intent.acquiredAt<p.at&&intent.completedTick<p.t);a(m.view.inventory.includes(intent.outputTarget));a.equal(m.actual.targetId,intent.outputTarget);
  const c=active.contacts.find(x=>x.actorId===p.actor&&x.completion.eventId===intent.firstEvent&&x.endTick===intent.completedTick);
  a(c);
  const previous=active.proposals.find(x=>x.proposal.kind==='acquisition'&&x.actor===p.actor&&x.t===c.t&&x.proposal.choice.action.targetId===intent.sourceTarget);
  a(previous);checks++;const proof=classifyTypedOutcome(p.actor,c);a(proof.ok&&['custody-acquired','material-detached'].includes(proof.effect));checks+=5;
  a(p.proposal.assessment.support.every(s=>s.supports.length>=2&&s.supports.every(r=>r.recognizedAt<previous.at&&r.sourceTarget!==intent.sourceTarget)));checks++;
  comparison={t:p.t,actor:p.actor,intent,base:p.base.action,choice:p.proposal.choice.action,active:endpoints(active,p.actor,intent.outputTarget,p.t),withheld:endpoints(withheld,p.actor,intent.outputTarget,p.t)};
  status='first-intention-use';
 }
 results.push({i,status,active:summary(active),withheld:summary(withheld),comparison});
}
const r={checks,panel,results};fs.writeFileSync('holdout-results.json',JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r,null,2));
