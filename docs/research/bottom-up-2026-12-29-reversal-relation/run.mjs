import a from 'node:assert/strict';import fs from 'node:fs';
import {newReversalWorld} from './reversal-world.mjs';import {createRelationLearner} from './relation-learner.mjs';import {optionalMenu} from './optional-menu.mjs';import {attestedRelation,pairContext} from './relation-evidence.mjs';
const seeds=Array.from({length:64},(_,i)=>2001+i),horizon=56,flip=16,bands=['touching','separated'],modes=['active','native','masked','stale'];
const opposite=x=>x==='turn'?'press':'turn',oldVerb=(law,b)=>b==='separated'?law:opposite(law);
const changed=x=>x.observed.kind==='change',newRecord=(r,mode,t)=>mode==='masked'||mode==='stale'&&t>flip;
const chooseMode=m=>m==='stale'?'active':m;
function simulate(seed,law,mode,{reverse=true}={}){
 const w=newReversalWorld(seed,law,{reverse}),l=createRelationLearner(w.actor),attempts=[],trace=[];
 const context=w.observe().objects.map(o=>pairContext(w.observe().objects,o.id).band);a.equal(context.filter(b=>b==='touching').length,16);a.equal(context.filter(b=>b==='separated').length,16);
 for(let t=1;t<=horizon;t++){
  const menu=optionalMenu(w,attempts,t,seed),choice=l.choose(menu,w.observe().objects,chooseMode(mode)),q=menu[choice.selected].action,untouched=!attempts.some(x=>x.action.targetId===q.targetId);
  const r=w.act(q),o=attestedRelation(w.actor,r);a.ok(o.ok,o.reason);
  const record=l.receive(r,{mask:newRecord(r,mode,t)});
  if(choice.ranked){
   a.ok(mode==='active'||mode==='stale');a.ok(untouched&&choice.evidence.event<t&&choice.gap>0&&choice.gap<1.5);a.notEqual(choice.evidence.target,q.targetId);a.equal(choice.evidence.cue,o.cue);
   const earlier=trace.find(x=>x.observed.event===choice.evidence.event);a.ok(earlier&&changed(earlier));a.deepEqual(earlier.observed,choice.evidence);
   if(mode==='active'){const last=trace.filter(x=>x.observed.cue===o.cue&&x.observed.verb===q.type).at(-1);a.equal(last.observed.event,choice.evidence.event);}
  }
  trace.push({t,menu,choice,r,observed:o,record,untouched});attempts.push({actorId:w.actor,action:q});
 }
 return trace;
}
function chronology(trace,law,b){
 const pre=trace.filter(x=>x.t<=flip&&x.observed.from===b&&x.observed.verb===oldVerb(law,b)&&changed(x));
 const old=pre.at(-1);
 if(!old)return {status:'no-prior-positive'};
 const matches=x=>x.observed.cue===old.observed.cue;
 const counter=trace.find(x=>x.t>flip&&matches(x)&&x.observed.verb===old.observed.verb&&x.observed.kind==='unchanged');
 if(!counter)return {status:'no-contradiction',old:old.t};
 const newBefore=trace.find(x=>x.t>flip&&x.t<counter.t&&matches(x)&&x.observed.verb===opposite(old.observed.verb)&&changed(x));
 const newDiscovery=trace.find(x=>x.t>counter.t&&matches(x)&&x.observed.verb===opposite(old.observed.verb)&&changed(x));
 if(!newDiscovery)return {status:'no-later-new-discovery',old:old.t,counter:counter.t,newBefore:newBefore?.t??null};
 // First actual rank meeting the prior-event gate, not selected by outcome.
 const gate=trace.find(x=>x.t>newDiscovery.t&&matches(x)&&x.choice.ranked&&x.choice.evidence.verb===newDiscovery.observed.verb&&x.choice.evidence.event>=newDiscovery.t&&x.r.request.targetId!==newDiscovery.r.request.targetId);
 if(!gate)return {status:'no-reuse-gate',old:old.t,counter:counter.t,newBefore:newBefore?.t??null,newDiscovery:newDiscovery.t};
 return {status:'gate',old:old.t,counter:counter.t,newBefore:newBefore?.t??null,newDiscovery:newDiscovery.t,gate:gate.t};
}
function matched(seed,law,trace,b){
 const z=chronology(trace,law,b);if(z.status!=='gate')return z;
 const gate=trace.find(r=>r.t===z.gate),controls={};
 for(const mode of ['native','masked','stale']){
  const w=newReversalWorld(seed,law),l=createRelationLearner(w.actor),attempts=[];
  for(const x of trace.slice(0,gate.t-1)){
   const menu=optionalMenu(w,attempts,x.t,seed);a.deepEqual(menu,x.menu);
   const r=w.act(x.r.request);a.deepEqual(r,x.r);const rec=l.receive(r,{mask:newRecord(r,mode,x.t)});
   if(mode==='native'||mode==='stale'&&x.t<=flip)a.deepEqual(rec,x.record);else a.equal(rec,null);
   attempts.push({actorId:w.actor,action:r.request});
  }
  const menu=optionalMenu(w,attempts,gate.t,seed);a.deepEqual(menu,gate.menu);
  const choice=l.choose(menu,w.observe().objects,chooseMode(mode)),r=w.act(menu[choice.selected].action),o=attestedRelation(w.actor,r);a.deepEqual(r.start,gate.r.start);a.ok(o.ok);
  controls[mode]={request:r.request,outcome:o.kind,from:o.from,to:o.to,ranked:choice.ranked,evidenceEvent:choice.evidence?.event??null};
 }
 const no=controls.native.outcome==='unchanged'&&controls.masked.outcome==='unchanged';
 return {...z,status:changed(gate)?no?'both-controls-no-change':'control-also-changed':'ranked-no-change',actual:{request:gate.r.request,outcome:gate.observed.kind,evidenceEvent:gate.choice.evidence.event,from:gate.observed.from,to:gate.observed.to},controls};
}
function stats(t,law){
 const post=t.filter(x=>x.t>flip),ranked=post.filter(x=>x.choice.ranked),stale=ranked.filter(x=>x.choice.evidence.event<=flip);
 let staleAfter=0,staleBefore=0,learned=0,learnedChanges=0;
 for(const x of stale){const counter=t.find(r=>r.t>flip&&r.t<x.t&&r.observed.cue===x.observed.cue&&r.observed.verb===x.observed.verb&&r.observed.kind==='unchanged');if(counter)staleAfter++;else staleBefore++;}
 for(const x of ranked.filter(x=>x.choice.evidence.event>flip)){learned++;if(changed(x))learnedChanges++;}
 return {preChanges:t.filter(x=>x.t<=flip&&changed(x)).length,postChanges:post.filter(changed).length,firstTargetChanges:post.filter(x=>x.untouched&&changed(x)).length,ranked:ranked.length,rankedChanges:ranked.filter(changed).length,staleBefore,staleAfter,newRanked:learned,newRankedChanges:learnedChanges};
}
const result=[];
for(const law of ['turn','press']){
 const rows=[];
 for(const seed of seeds){
  const traces=Object.fromEntries(modes.map(mode=>[mode,simulate(seed,law,mode)]));
  a.deepEqual(traces.native.map(x=>x.r),traces.masked.map(x=>x.r));
  // First 16 actions of stale match active exactly. No old outcome retained by stale from after switch.
  a.deepEqual(traces.active.slice(0,flip),traces.stale.slice(0,flip));
  const stable=simulate(seed,law,'active',{reverse:false});
  a.deepEqual(stable.slice(0,flip),traces.active.slice(0,flip));
  const stableRanks=stable.filter(x=>x.choice.ranked);a.ok(stableRanks.every(changed));
  const matches=Object.fromEntries(bands.map(b=>[b,matched(seed,law,traces.active,b)]));
  const stat=Object.fromEntries(modes.map(m=>[m,stats(traces[m],law)]));a.equal(stat.active.staleAfter,0);
  rows.push({seed,...stat,matches,stableRanked:stableRanks.length});
 }
 const summary={};
 for(const mode of modes)summary[mode]=Object.fromEntries(Object.keys(rows[0][mode]).map(k=>[k,rows.reduce((n,r)=>n+r[mode][k],0)]));
 summary.matched=Object.fromEntries(bands.map(b=>[b,Object.fromEntries(Object.entries(Object.groupBy(rows,x=>x.matches[b].status)).map(([k,v])=>[k,v.length]))]));
 summary.bothCausal=rows.filter(x=>bands.every(b=>x.matches[b].status==='both-controls-no-change')).length;
 const gates=rows.flatMap(x=>bands.map(b=>x.matches[b])).filter(x=>x.actual);
 summary.staleAtGate={alsoChanges:gates.filter(x=>x.controls.stale.outcome==='change').length,noChange:gates.filter(x=>x.controls.stale.outcome==='unchanged').length};
 summary.stableRanked=rows.reduce((n,r)=>n+r.stableRanked,0);
 summary.pairFirstTarget={better:rows.filter(r=>r.active.firstTargetChanges>r.native.firstTargetChanges).length,equal:rows.filter(r=>r.active.firstTargetChanges===r.native.firstTargetChanges).length,worse:rows.filter(r=>r.active.firstTargetChanges<r.native.firstTargetChanges).length};
 result.push({law,summary,rows});console.log(law,JSON.stringify(summary));
}
fs.writeFileSync('results.json',JSON.stringify(result,null,2)+'\n');fs.writeFileSync('expected-compact.json',JSON.stringify(result.map(({law,summary})=>({law,summary})),null,2)+'\n');
