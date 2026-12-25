import a from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {validateNativeEvidence} from './native-evidence.mjs';
const json=p=>JSON.parse(read(p)),normalize=o=>JSON.parse(JSON.stringify(o,(k,v)=>k==='worldId'?'<world>':v));
const results=[];let checks=0;
const test=(label,f)=>{f();checks++;console.log('PASS',label)};
const key=x=>JSON.stringify(x);
const asAction=c=>({type:c.type,targetId:c.targetId});
const matched=(row,action)=>row?.type===action?.type&&row?.targetId===action?.targetId;
function successes(run,actor,target,from){
 return run.contacts.filter(c=>c.actorId===actor&&c.request.targetId===target&&c.start.elapsed>=from&&validateNativeEvidence(actor,c).ok);
}
function firstContact(run,gate,action){
 return run.contacts.find(c=>c.actorId===gate.actor&&c.start.elapsed===gate.at&&matched(c.request,action));
}
function brief(c){
 if(!c)return null;
 const e=validateNativeEvidence(c.actorId,c);
 return {start:c.start.elapsed,end:c.end.elapsed,event:c.completion.eventId,action:c.request,code:c.completion.result.code,ok:c.completion.result.ok,paid:c.completion.result.durationSeconds,verifiedChange:e.ok,successor:e.successor??null};
}
for(const i of json("panel.json").keys()){
 const n=json('native-'+i+'.json'),s=json('shadow-'+i+'.json'),b=json('active-'+i+'.json');
 test('site '+i+' native and withheld action rows identical',()=>a.deepEqual(n.rows,s.rows));
 test('site '+i+' native and withheld contact evidence identical',()=>a.deepEqual(n.contacts,s.contacts));
 test('site '+i+' native and withheld final actor state identical',()=>a.deepEqual(normalize(n.final),normalize(s.final)));

 const g=b.first,h=s.first;
 if(!g||!h){a.equal(g,h);test('site '+i+' no gate: active exactly matches withheld receipts and actor state',()=>{a.deepEqual(b.rows,s.rows);a.deepEqual(b.contacts,s.contacts);a.deepEqual(normalize(b.final),normalize(s.final));});results.push({i,status:'no eligible gate',accepted:s.accepted.length,optional:s.stats.optional,withMemory:s.stats.withMemory,proposals:s.opportunities.length,priorTried:s.opportunities.filter(x=>x.previouslyTried).length});continue;}
 test('site '+i+' same first gate and candidate set; control withholds only rank',()=>{
  for(const k of ['t','at','actor','proposal','previouslyTried','eligible','choices','currentObjects','physiology','foodEffects'])a.deepEqual(normalize(g[k]),normalize(h[k]),k);
  a.equal(g.eligible,true);a.equal(g.previouslyTried,false);a.equal(g.candidateChosen,true);a.equal(h.baseMatched,true);a.equal(h.candidateChosen,false);a.equal(g.need,'understanding');a.equal(h.need,'understanding');
 });
 test('site '+i+' exact pre-gate receipts and contacts',()=>{
  a.deepEqual(b.rows.filter(x=>x.t<g.t),s.rows.filter(x=>x.t<g.t));
  a.deepEqual(b.contacts.filter(x=>x.endTick<g.t),s.contacts.filter(x=>x.endTick<g.t));
 });
 const source=g.proposal.evidence,target=g.proposal.candidate.action.targetId;
 const origin=b.contacts.find(c=>c.actorId===g.actor&&c.completion.eventId===source.event);
 test('site '+i+' personal evidence prior to new target',()=>{
  a.ok(origin);a.ok(validateNativeEvidence(g.actor,origin).ok);a.equal(origin.end.elapsed,source.at);a.ok(source.at<g.at);a.equal(origin.request.targetId,source.target);a.notEqual(target,source.target);
  a.ok(source.actor===g.actor&&source.verb===g.proposal.candidate.action.type);
  a.ok(g.proposal.gap>0&&g.proposal.gap<1.5);a.ok(g.currentObjects.some(o=>o.id===target&&o.count>0));
 });
 const act=firstContact(b,g,g.actual),ctl=firstContact(s,h,h.actual);
 const dispatch=(r,gate,action)=>r.rows.find(x=>x.t===gate.t&&x.actorId===gate.actor&&x.row.kind==='dispatch-return'&&matched(x.row.normalizedRequest,action));
 test('site '+i+' real dispatch admission',()=>{a.ok(dispatch(b,g,g.actual)?.row.admitted);a.ok(dispatch(s,h,h.actual)?.row.admitted)});
 const full=successes(b,g.actor,target,g.at),control=successes(s,g.actor,target,g.at);
 const end=act?.end.elapsed??g.at;
 const actorAtGateFood=g.foodEffects.filter(x=>x.effect==='sustained');
 const priorFeedback=g.physiology.feedback.filter(x=>x.effect==='sustained');
 const sampledBefore=g.physiology.stomach.filter(x=>x.provenance==='sampled');
 const finalActive=b.final.find(x=>x.id===g.actor);
 const effectsThroughEnd=[...finalActive.discovery.effects].filter(x=>x.effect==='sustained'&&x.at<=end);
 results.push({i,status:act&&validateNativeEvidence(g.actor,act).ok?'actual-choice-produced-change':'no immediate verified change',actor:g.actor,decisionAt:g.at,source:brief(origin),selected:brief(act),alternative:brief(ctl),activeFirst:brief(full[0]),withheldFirst:brief(control[0]),delta:full.length&&control.length?control[0].end.elapsed-full[0].end.elapsed:null,controlCensored:!control.length,horizon:b.seconds,gap:g.proposal.gap,priorSustained:actorAtGateFood,priorFeedback,sampledBefore:sampledBefore.map(x=>({objectId:x.objectId,at:x.at,absorbedKcal:x.absorbedKcal})),sustainedThroughEnd:effectsThroughEnd});
}
write('summary.json',JSON.stringify({checks,results},null,2)+'\n');console.log(JSON.stringify({checks,results},null,2));
