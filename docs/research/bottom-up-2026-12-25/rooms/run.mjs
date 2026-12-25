import a from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {createAssembly,optionalMenu} from './assembly.mjs';
import {newProspectiveLearner} from './prospective.mjs';
const seeds=Array.from({length:64},(_,i)=>i+129),horizon=64;
function simulate(seed,law,enabled){
 const w=createAssembly(seed,law),l=newProspectiveLearner(w.actor,{enabled}),attempts=[],trace=[];
 for(let t=1;t<=horizon;t++){
  const views=w.observe().objects,menu=optionalMenu(w,attempts,t,seed),choice=l.choose(menu,views);
  const r=w.act(menu[choice.selected].action),record=l.receive(r);
  trace.push({t,menu,choice,r,record});
  attempts.push(r.request);
 }
 const state=l.inspect();
 return {trace,events:state.events,chains:state.base.events};
}
const isChange=x=>x?.r.completion.result.code==='piece_separated';
const outcome=x=>x?.r.end.objects.find(o=>o.id===x.r.completion.result.resultObjectId);
const complete=x=>isChange(x)&&outcome(x)?.appearance.shape==='round'; // Evaluation only.
function compare(f,c){
 const i=f.trace.findIndex((x,j)=>JSON.stringify(x.r)!==JSON.stringify(c.trace[j].r));
 if(i===-1){a.deepEqual(f.trace,c.trace);const firstChain=f.chains.find(e=>e.type==='chain');
  if(!firstChain)return {status:'no-prior-chain'};
  const after=f.trace.filter(x=>x.t>firstChain.second);
  if(!after.some(x=>x.r.request.type==='move'))return {status:'no-post-chain-move'};
  return {status:'no-changed-first-choice-after-move'};}
 const row=f.trace[i],alt=c.trace[i],q=row.choice.prospective;
 a.equal(q?.phase,'first');
 a.deepEqual(f.trace.slice(0,i),c.trace.slice(0,i));a.deepEqual(row.menu,alt.menu);a.deepEqual(row.r.start,alt.r.start);
 a.ok(alt.r.dispatch.admitted&&alt.r.completion.result.ok&&alt.r.completion.result.durationSeconds>0);
 a.notDeepEqual(row.r.request,alt.r.request);
 const [s,t]=q.prior.map(j=>f.trace[j-1]);
 a.ok(isChange(s)&&isChange(t));a.equal(s.r.completion.result.resultObjectId,t.r.request.targetId);
 a.notEqual(s.r.request.targetId,row.r.request.targetId);
 a.ok(s.t<t.t&&t.t<row.t);
 const crossed=s.r.start.room!==row.r.start.room;
 const moveAfterChain=f.trace.slice(t.t,i).find(z=>z.r.request.type==='move'&&z.r.start.room!==z.r.end.room);
 const crossArea=crossed&&!!moveAfterChain;
 const first=f.events.find(x=>x.type==='first-completion'&&x.event===row.r.completion.eventId);a.ok(first);
 if(!first.success)return {status:'first-no-effect',crossArea,step:row.t,alternative:alt.r.request};
 a.ok(isChange(row));a.ok(!f.trace.slice(0,i).some(x=>x.r.request.targetId===row.r.request.targetId));
 const second=f.events.find(x=>x.type==='second-completion'&&x.first===first.event);
 const actualSecond=second&&f.trace[second.event-1];
 if(!second?.success)return {status:'first-only',crossArea,step:row.t,source:first.source,output:first.output,secondAttempt:second??null,alternative:alt.r.request};
 a.ok(complete(actualSecond));a.equal(actualSecond.r.request.targetId,row.r.completion.result.resultObjectId);
 const completions=[];
 for(const x of c.trace.slice(i)){
  if(x.r.request.targetId!==row.r.request.targetId||!isChange(x))continue;
  const output=x.r.completion.result.resultObjectId;
  const y=c.trace.find(z=>z.t>x.t&&z.r.request.targetId===output&&complete(z));
  if(y)completions.push(y.r.end.elapsed);
 }
 const elapsed=actualSecond.r.end.elapsed,control= completions.length?Math.min(...completions):null;
 return {status:control===null||control>elapsed?'sequence-benefit':'sequence-not-faster',crossArea,moveStep:moveAfterChain?.t??null,priorRoom:s.r.start.room,newRoom:row.r.start.room,step:row.t,prior:q.prior,source:first.source,output:first.output,firstAction:row.r.request,secondAction:actualSecond.r.request,
  secondStep:actualSecond.t,secondProspective:actualSecond.choice.prospective?.phase==='second',secondReactive:!!actualSecond.choice.connection,
  elapsed,controlElapsed:control,alternative:alt.r.request,alternativeResult:alt.r.completion.result.code};
}
const rows=[],summary={};
for(const law of ['slide','twist']){
 for(const seed of seeds){
  const full=simulate(seed,law,true),control=simulate(seed,law,false);
  rows.push({law,seed,matched:compare(full,control),fullEffects:full.trace.filter(complete).length,controlEffects:control.trace.filter(complete).length,fullMoves:full.trace.filter(x=>x.r.request.type==='move').length,controlMoves:control.trace.filter(x=>x.r.request.type==='move').length});
 }
 const aRows=rows.filter(x=>x.law===law);const s={cases:aRows.length,matched:{}};
 for(const row of aRows)s.matched[row.matched.status]=(s.matched[row.matched.status]??0)+1;
 const benefits=aRows.filter(x=>x.matched.status==='sequence-benefit');
 s.crossAreaBenefits=benefits.filter(x=>x.matched.crossArea).length;
 s.crossAreaInterventions=aRows.filter(x=>x.matched.crossArea).length;
 s.fullMoved=aRows.filter(x=>x.fullMoves>0).length;
 s.controlMoved=aRows.filter(x=>x.controlMoves>0).length;
 s.controlsLater=benefits.filter(x=>x.matched.controlElapsed!=null).length;
 s.controlsCensored=benefits.filter(x=>x.matched.controlElapsed==null).length;
 s.secondProspective=benefits.filter(x=>x.matched.secondProspective).length;
 s.secondReactive=benefits.filter(x=>x.matched.secondReactive).length;
 s.secondNative=benefits.length-s.secondProspective-s.secondReactive;
 s.fullEffects=aRows.reduce((s,x)=>s+x.fullEffects,0);s.controlEffects=aRows.reduce((s,x)=>s+x.controlEffects,0);
 summary[law]=s;
}
writeFileSync('results.json',JSON.stringify({summary,rows},null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
