import a from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {createAssembly,optionalMenu} from './assembly.mjs';
import {newConnectionLearner} from './connection.mjs';
const seeds=Array.from({length:64},(_,i)=>i+1),horizon=40;
function simulate(seed,law,enabled){
 const w=createAssembly(seed,law),l=newConnectionLearner(w.actor,{enabled}),attempts=[],trace=[];
 for(let t=1;t<=horizon;t++){
  const views=w.observe().objects,menu=optionalMenu(w,attempts,t,seed),choice=l.choose(menu,views);
  const r=w.act(menu[choice.selected].action),record=l.receive(r);
  trace.push({t,menu,choice,r,record});
  attempts.push(r.request);
 }
 return {trace,paths:l.inspect().paths,events:l.inspect().events};
}
const isChange=x=>x?.r.completion.result.code==='piece_separated';
function outcome(r){return r?.r.end.objects.find(o=>o.id===r.r.completion.result.resultObjectId);}
function chainResult(r){return isChange(r)&&outcome(r)?.appearance.shape==='round';} // evaluator only
function summarize({trace,events}){
 return {discoveredChain:events.some(x=>x.type==='chain'),physicalSecondEffects:trace.filter(chainResult).length,
   connectionChoices:trace.filter(x=>x.choice.connection).length,connectionEffects:trace.filter(x=>x.choice.connection&&chainResult(x)).length};
}
function compare(f,c){
 const i=f.trace.findIndex((x,j)=>JSON.stringify(x.r)!==JSON.stringify(c.trace[j].r));
 if(i===-1){a.deepEqual(f.trace,c.trace);return {status:f.events.some(x=>x.type==='chain')?'no-changed-choice':'no-chain'};}
 const row=f.trace[i],alt=c.trace[i],q=row.choice.connection;
 a.ok(q);a.deepEqual(f.trace.slice(0,i),c.trace.slice(0,i));a.deepEqual(row.menu,alt.menu);a.deepEqual(row.r.start,alt.r.start);
 a.ok(alt.r.dispatch.admitted&&alt.r.completion.result.ok&&alt.r.completion.result.durationSeconds>0);a.notDeepEqual(row.r.request,alt.r.request);
 const [s,t]=q.prior.map(j=>f.trace[j-1]),p=f.trace[q.produced-1];
 a.ok(isChange(s)&&isChange(t)&&isChange(p));
 a.equal(s.r.completion.result.resultObjectId,t.r.request.targetId);
 a.equal(p.r.completion.result.resultObjectId,row.r.request.targetId);
 a.notEqual(s.r.request.targetId,p.r.request.targetId);a.notEqual(t.r.request.targetId,p.r.completion.result.resultObjectId);
 a.ok(s.t<t.t&&t.t<p.t&&p.t<row.t);
 const elapsed=row.r.end.elapsed,id=row.r.request.targetId;
 const eventual=c.trace.find(x=>x.t>=row.t&&x.r.request.targetId===id&&chainResult(x));
 return {status:chainResult(row)?(chainResult(alt)?'both-second-effect':'immediate-connection-benefit'):(chainResult(alt)?'immediate-cost':'both-no-second-effect'),
  t:row.t,prior:q.prior,produced:q.produced,operation:row.r.request,alternative:alt.r.request,alternativeResult:alt.r.completion.result.code,
  output:id,elapsed,controlSameTargetElapsed:eventual?.r.end.elapsed??null};
}
const results=[],summary={};
for(const law of ['slide','twist']){
 for(const seed of seeds){
  const f=simulate(seed,law,true),c=simulate(seed,law,false);
  results.push({law,seed,full:summarize(f),control:summarize(c),matched:compare(f,c)});
 }
 const rows=results.filter(x=>x.law===law),s={cases:rows.length,matched:{},full:{},control:{}};
 for(const row of rows)s.matched[row.matched.status]=(s.matched[row.matched.status]??0)+1;
 for(const arm of ['full','control']){
  s[arm].discovered=rows.filter(x=>x[arm].discoveredChain).length;
  for(const k of ['physicalSecondEffects','connectionChoices','connectionEffects'])s[arm][k]=rows.reduce((sum,x)=>sum+x[arm][k],0);
 }
 s.laterControl=rows.filter(x=>x.matched.status==='immediate-connection-benefit'&&x.matched.controlSameTargetElapsed!=null).length;
 s.censoredControl=rows.filter(x=>x.matched.status==='immediate-connection-benefit'&&x.matched.controlSameTargetElapsed==null).length;
 summary[law]=s;
}
writeFileSync('results.json',JSON.stringify({summary,results},null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
