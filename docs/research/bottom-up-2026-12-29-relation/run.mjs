import a from 'node:assert/strict';import fs from 'node:fs';
import {newRelationalWorld} from './relational-world.mjs';
import {optionalMenu} from './optional-menu.mjs';
import {createRelationLearner} from './relation-learner.mjs';
import {attestedRelation} from './relation-evidence.mjs';
const seeds=Array.from({length:32},(_,i)=>i+1),horizon=28;
function simulate(seed,law,initial,mode){
 const w=newRelationalWorld(seed,law,initial),l=createRelationLearner(w.actor),attempts=[],trace=[];
 for(let t=1;t<=horizon;t++){
  const menu=optionalMenu(w,attempts,t,seed),choice=l.choose(menu,w.observe().objects,mode);
  const r=w.act(menu[choice.selected].action),observed=attestedRelation(w.actor,r);
  a.ok(observed.ok,observed.reason);
  const record=l.receive(r,{mask:mode==='masked'});if(mode==='masked')a.equal(record,null);
  if(choice.ranked){
   a.equal(mode,'active');a.ok(choice.evidence.event<t);a.ok(choice.gap>0&&choice.gap<1.5);a.ok(!attempts.some(x=>x.action.targetId===r.request.targetId));a.notEqual(choice.evidence.target,r.request.targetId);
  }
  trace.push({t,menu,choice,r,observed,record});attempts.push({actorId:w.actor,action:r.request});
 }
 return trace;
}
const changed=x=>x.observed.kind==='change';
function stats(t){const first=t.find(changed),ranked=t.filter(x=>x.choice.ranked);return {first:first?.t??null,reuse:ranked.find(changed)?.t??null,changes:t.filter(changed).length,ranked:ranked.length};}
function matched(seed,law,initial,trace){
 const first=trace.find(changed);if(!first)return {status:'no-discovery'};
 // First ranked action, regardless of whether it worked. Do not select the
 // first successful ranked contact; that would conceal false predictions.
 const gate=trace.find(x=>x.t>first.t&&x.choice.ranked);
 if(!gate)return {status:'no-qualifying-choice'};
 const controls={};
 for(const mode of ['native','masked']){
  const w=newRelationalWorld(seed,law,initial),l=createRelationLearner(w.actor),attempts=[];
  for(const x of trace.slice(0,gate.t-1)){
   const menu=optionalMenu(w,attempts,x.t,seed);a.deepEqual(menu,x.menu);
   const r=w.act(x.r.request);a.deepEqual(r,x.r);
   const record=l.receive(r,{mask:mode==='masked'});
   if(mode==='native')a.deepEqual(record,x.record);else a.equal(record,null);
   attempts.push({actorId:w.actor,action:r.request});
  }
  const menu=optionalMenu(w,attempts,gate.t,seed);a.deepEqual(menu,gate.menu);
  const choice=l.choose(menu,w.observe().objects,mode),r=w.act(menu[choice.selected].action);
  a.deepEqual(r.start,gate.r.start);a.ok(!choice.ranked);
  const proof=attestedRelation(w.actor,r);a.ok(proof.ok);
  controls[mode]={request:r.request,outcome:proof.kind,from:proof.from,to:proof.to};
 }
 const good=changed(gate),both=Object.values(controls).every(x=>x.outcome==='unchanged');
 return {status:good?(both?'both-controls-no-change':'control-also-changed'):'ranked-no-change',gate:gate.t,first:first.t,learnedVerb:gate.choice.evidence.verb,from:gate.observed.from,to:gate.observed.to,newTarget:gate.r.request.targetId,priorTarget:gate.choice.evidence.target,controls};
}
const results=[];
for(const initial of ['separated','touching'])for(const law of ['turn','press']){
 const rows=[];
 for(const seed of seeds){
  const m=Object.fromEntries(['active','native','masked'].map(mode=>[mode,simulate(seed,law,initial,mode)]));
  // Full masked and no-use baselines must be behaviorally identical; learning
  // changes nothing until its decision is used.
  a.deepEqual(m.native.map(x=>x.r),m.masked.map(x=>x.r));
  rows.push({seed,...Object.fromEntries(Object.entries(m).map(([k,v])=>[k,stats(v)])),matched:matched(seed,law,initial,m.active)});
 }
 const matchedCounts=Object.fromEntries(Object.entries(Object.groupBy(rows,x=>x.matched.status)).map(([k,v])=>[k,v.length]));
 const totals={};for(const k of ['active','native','masked'])totals[k]={discovered:rows.filter(r=>r[k].first!==null).length,rankedReuse:rows.filter(r=>r[k].reuse!==null).length,changes:rows.reduce((n,r)=>n+r[k].changes,0),ranked:rows.reduce((n,r)=>n+r[k].ranked,0)};
 results.push({initial,law,matchedCounts,totals,rows});console.log(initial,law,matchedCounts,totals);
}
fs.writeFileSync('results.json',JSON.stringify(results,null,2)+'\n');
