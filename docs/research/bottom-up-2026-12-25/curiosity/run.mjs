import a from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {newWorkbench,optionalMenu} from './workbench.mjs';
import {createCuriousLearner} from './curiosity.mjs';
const reverseAt=8,horizon=28,opposite=v=>v==='turn'?'press':'turn';
const seeds=Array.from({length:128},(_,i)=>i+1);
function simulate(seed,law,enabled,reverse=true){
 const w=newWorkbench(seed,law,{reverseAt:reverse?reverseAt:null}),l=createCuriousLearner(w.actor,{enabled}),attempts=[],trace=[];
 for(let t=1;t<=horizon;t++){
  const views=w.observe().objects,menu=optionalMenu(w,attempts,t,seed),choice=l.choose(menu,views);
  const r=w.act(menu[choice.selected].action),record=l.receive(r);
  trace.push({t,menu,choice,r,record});
  attempts.push({actorId:w.actor,action:r.request});
 }
 return {trace,events:l.inspect().events};
}
const isRelease=x=>x.r.completion.result.code==='loose_disc';
function stats({trace,events},law){
 const p=trace.filter(x=>x.t>reverseAt),first=p.find(isRelease),curiosity=trace.filter(x=>x.choice.curiosity);
 return {firstNew:first?.t??null,releaseCount:p.filter(isRelease).length,oldAttempts:p.filter(r=>r.r.request.type===law&&r.r.start.objects.some(o=>o.id===r.r.request.targetId&&o.appearance.shape==='ring'&&o.count>0)).length,
  oldDiscovery:trace.slice(0,reverseAt).some(isRelease),curiosity:curiosity.length,curiosityPaid:curiosity.reduce((s,x)=>s+x.r.completion.result.durationSeconds,0),questions:events.filter(x=>x.type==='opened').length,
  curiosityReleases:curiosity.filter(isRelease).length,looks:p.filter(x=>x.r.request.type==='look').length};
}
function compare(seed,law,full,control){
 const f=full.trace,c=control.trace,i=f.findIndex((x,j)=>JSON.stringify(x.r)!==JSON.stringify(c[j].r));
 if(i===-1){a.deepEqual(f,c);return {status:full.events.some(x=>x.type==='opened')?'no-choice':'no-question'};}
 a.ok(f[i].choice.curiosity);a.deepEqual(f.slice(0,i),c.slice(0,i));a.deepEqual(f[i].menu,c[i].menu);a.deepEqual(f[i].r.start,c[i].r.start);
 a.notDeepEqual(f[i].r.request,c[i].r.request);a.ok(c[i].r.dispatch.admitted&&c[i].r.completion.result.durationSeconds>0&&c[i].r.completion.result.ok);
 const q=full.events.find(e=>e.type==='opened'&&e.event===f[i].choice.curiosity.event);
 a.ok(q&&q.event<i+1&&q.prior<q.event);a.equal(f[q.event-1].record.kind,'unchanged');a.equal(f[q.prior-1].record.kind,'change');
 return {status:isRelease(f[i])&&!isRelease(c[i])?'immediate-release-benefit':isRelease(f[i])&&isRelease(c[i])?'both-release':!isRelease(f[i])&&isRelease(c[i])?'immediate-cost':'both-no-release',
  step:i+1,question:q,chosen:f[i].r.request,alternative:c[i].r.request,gap:f[i].choice.curiosity.gap};
}
const result=[];
for(const law of ['turn','press'])for(const seed of seeds){
 const f=simulate(seed,law,true),c=simulate(seed,law,false),row={seed,law,cohort:seed<=64?'diagnostic':'holdout',full:stats(f,law),control:stats(c,law),matched:compare(seed,law,f,c)};
 const steadyF=simulate(seed,law,true,false),steadyC=simulate(seed,law,false,false);
 a.deepEqual(steadyF.trace,steadyC.trace);a.equal(steadyF.events.length,0);
 result.push(row);
}
const summary={};
for(const cohort of ['diagnostic','holdout']){
 const r=result.filter(x=>x.cohort===cohort);
 const s={conditions:r.length,matched:{},full:{},control:{}};
 for(const row of r)s.matched[row.matched.status]=(s.matched[row.matched.status]??0)+1;
 for(const arm of ['full','control']){
  const vals=r.map(x=>x[arm]);s[arm].discovered=vals.filter(v=>v.firstNew!==null).length;
  for(const key of ['releaseCount','oldAttempts','curiosity','curiosityPaid','questions','curiosityReleases','looks'])s[arm][key]=vals.reduce((sum,v)=>sum+v[key],0);
 }
 s.rescued=r.filter(x=>x.control.firstNew===null&&x.full.firstNew!==null).length;
 s.regressed=r.filter(x=>x.control.firstNew!==null&&x.full.firstNew===null).length;
 s.both=r.filter(x=>x.control.firstNew!==null&&x.full.firstNew!==null).length;
 s.firstDiscoveryEarlier=r.filter(x=>x.control.firstNew!==null&&x.full.firstNew!==null&&x.full.firstNew<x.control.firstNew).length;
 summary[cohort]=s;
}
writeFileSync('results.json',JSON.stringify({summary,steadyPairs:result.length,result},null,2)+'\n');
console.log(JSON.stringify({summary,steadyPairs:result.length},null,2));
