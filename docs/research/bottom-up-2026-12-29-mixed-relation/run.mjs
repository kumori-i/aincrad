import a from 'node:assert/strict';import fs from 'node:fs';import {newMixedWorld} from './mixed-world.mjs';import {createRelationLearner} from './relation-learner.mjs';import {createBlindLearner} from './blind-learner.mjs';import {optionalMenu} from './optional-menu.mjs';import {attestedRelation,pairContext} from './relation-evidence.mjs';
const seeds=Array.from({length:64},(_,i)=>1001+i),horizon=40,bands=['touching','separated'],modes=['active','native','masked','blind'];
const make=(w,mode)=>mode==='blind'?createBlindLearner(w.actor):createRelationLearner(w.actor);
const rankMode=m=>m==='blind'?'active':m;
const changed=t=>t.observed.kind==='change';
function simulate(seed,law,mode){
 const w=newMixedWorld(seed,law),l=make(w,mode),attempts=[],trace=[];
 const contexts=w.observe().objects.map(o=>pairContext(w.observe().objects,o.id)).map(c=>c.band);
 a.equal(contexts.filter(x=>x==='touching').length,12);a.equal(contexts.filter(x=>x==='separated').length,12);
 for(let t=1;t<=horizon;t++){
  const views=w.observe().objects,menu=optionalMenu(w,attempts,t,seed),choice=l.choose(menu,views,rankMode(mode));
  const q=menu[choice.selected].action,untouched=!attempts.some(x=>x.action.targetId===q.targetId),r=w.act(q),observed=attestedRelation(w.actor,r);
  a.ok(observed.ok,observed.reason);const record=l.receive(r,{mask:mode==='masked'});
  if(mode==='masked')a.equal(record,null);
  if(choice.ranked){
   a.ok(mode==='active'||mode==='blind');a.ok(untouched);a.ok(choice.evidence.event<t);a.ok(choice.gap>0&&choice.gap<1.5);a.notEqual(choice.evidence.target,q.targetId);
   const past=trace.find(x=>x.observed.event===choice.evidence.event);a.ok(past&&changed(past));a.deepEqual(past.observed,choice.evidence);
   if(mode==='active')a.equal(choice.evidence.cue,observed.cue);
  }
  trace.push({t,menu,choice,r,observed,record,untouched});attempts.push({actorId:w.actor,action:q});
 }
 return trace;
}
function stats(t){
 const result={changes:t.filter(changed).length,firstTargetChanges:t.filter(r=>r.untouched&&changed(r)).length,ranked:t.filter(r=>r.choice.ranked).length,rankedChanges:t.filter(r=>r.choice.ranked&&changed(r)).length};
 result.context=Object.fromEntries(bands.map(b=>{let rows=t.filter(r=>r.observed.from===b);return [b,{discovery:rows.find(changed)?.t??null,firstRank:rows.find(r=>r.choice.ranked)?.t??null,reuse:rows.find(r=>r.choice.ranked&&changed(r))?.t??null,firstTargetChanges:rows.filter(r=>r.untouched&&changed(r)).length}]}));
 return result;
}
function matched(seed,law,t,band){
 // First actual ranked selection for this observable state, successful or not.
 const gate=t.find(r=>r.choice.ranked&&r.observed.from===band);if(!gate)return {status:'no-gate'};
 const controls={};
 for(const mode of ['native','masked','blind']){
  const w=newMixedWorld(seed,law),l=make(w,mode),attempts=[];
  for(const x of t.slice(0,gate.t-1)){
   const menu=optionalMenu(w,attempts,x.t,seed);a.deepEqual(menu,x.menu);
   const r=w.act(x.r.request);a.deepEqual(r,x.r);const record=l.receive(r,{mask:mode==='masked'});
   if(mode!=='masked')a.deepEqual(record,x.record);else a.equal(record,null);
   attempts.push({actorId:w.actor,action:r.request});
  }
  const menu=optionalMenu(w,attempts,gate.t,seed);a.deepEqual(menu,gate.menu);
  const c=l.choose(menu,w.observe().objects,rankMode(mode)),r=w.act(menu[c.selected].action);a.deepEqual(r.start,gate.r.start);
  const x=attestedRelation(w.actor,r);a.ok(x.ok);controls[mode]={action:r.request,from:x.from,to:x.to,outcome:x.kind,ranked:c.ranked,evidenceFrom:c.evidence?.from??null};
 }
 const none=controls.native.outcome==='unchanged'&&controls.masked.outcome==='unchanged';
 return {status:changed(gate)?none?'both-controls-no-change':'control-also-changed':'ranked-no-change',t:gate.t,action:gate.r.request,from:gate.observed.from,to:gate.observed.to,prior:{event:gate.choice.evidence.event,verb:gate.choice.evidence.verb,target:gate.choice.evidence.target,from:gate.choice.evidence.from,to:gate.choice.evidence.to},controls};
}
const result=[];
for(const law of ['turn','press']){
 const rows=[];
 for(const seed of seeds){
  const traces=Object.fromEntries(modes.map(mode=>[mode,simulate(seed,law,mode)]));
  a.deepEqual(traces.native.map(x=>x.r),traces.masked.map(x=>x.r));
  const matches=Object.fromEntries(bands.map(b=>[b,matched(seed,law,traces.active,b)]));
  rows.push({seed,...Object.fromEntries(modes.map(m=>[m,stats(traces[m])])),matches});
 }
 const summary={};
 for(const mode of modes){
  const r=rows.map(x=>x[mode]);
  summary[mode]={changes:r.reduce((s,x)=>s+x.changes,0),firstTargetChanges:r.reduce((s,x)=>s+x.firstTargetChanges,0),ranked:r.reduce((s,x)=>s+x.ranked,0),rankedChanges:r.reduce((s,x)=>s+x.rankedChanges,0),bothDiscovered:r.filter(x=>bands.every(b=>x.context[b].discovery!==null)).length,bothReuse:r.filter(x=>bands.every(b=>x.context[b].reuse!==null)).length};
 }
 summary.matched=Object.fromEntries(bands.map(b=>[b,Object.fromEntries(Object.entries(Object.groupBy(rows,x=>x.matches[b].status)).map(([k,v])=>[k,v.length]))]));
 summary.bothCausal=rows.filter(x=>bands.every(b=>x.matches[b].status==='both-controls-no-change')).length;
 const gates=rows.flatMap(x=>bands.map(b=>x.matches[b])).filter(x=>x.status!=='no-gate');
 summary.blindAtGate={alsoChanges:gates.filter(g=>g.controls.blind.outcome==='change').length,noChange:gates.filter(g=>g.controls.blind.outcome==='unchanged').length,wrongContextRank:gates.filter(g=>g.controls.blind.ranked&&g.controls.blind.evidenceFrom!==g.controls.blind.from&&g.controls.blind.outcome==='unchanged').length};
 summary.pairFirstTarget={better:rows.filter(r=>r.active.firstTargetChanges>r.native.firstTargetChanges).length,equal:rows.filter(r=>r.active.firstTargetChanges===r.native.firstTargetChanges).length,worse:rows.filter(r=>r.active.firstTargetChanges<r.native.firstTargetChanges).length};
 result.push({law,summary,rows});console.log(law,JSON.stringify(summary));
}
fs.writeFileSync('results.json',JSON.stringify(result,null,2)+'\n');fs.writeFileSync('expected-compact.json',JSON.stringify(result.map(({law,summary})=>({law,summary})),null,2)+'\n');
