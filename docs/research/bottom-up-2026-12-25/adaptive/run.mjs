import a from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {newWorkbench,optionalMenu} from './workbench.mjs';
import {createLearner} from './learner.mjs';
const seeds=Array.from({length:64},(_,i)=>i+1),reverseAt=8,horizon=28,opposite=v=>v==='turn'?'press':'turn';
function simulate(seed,law,mode,{reverse=true}={}){
 const w=newWorkbench(seed,law,{reverseAt:reverse?reverseAt:null}),l=createLearner(w.actor),attempts=[],trace=[];
 for(let t=1;t<=horizon;t++){
  const views=w.observe().objects,menu=optionalMenu(w,attempts,t,seed),choice=l.choose(menu,views,mode);
  const r=w.act(menu[choice.selected].action),record=l.receive(r);
  trace.push({t,menu,choice,r,record});
  attempts.push({actorId:w.actor,action:r.request});
 }
 return trace;
}
const isRelease=row=>row.r.completion.result.code==='loose_disc';
const post=trace=>trace.filter(x=>x.t>reverseAt);
function stats(trace,law){
 const p=post(trace),newVerb=opposite(law),first=p.find(isRelease),oldAttempts=p.filter(r=>r.r.request.type===law&&r.r.start.objects.some(o=>o.id===r.r.request.targetId&&o.appearance.shape==='ring'&&o.count>0)).length;
 const firstPre=trace.slice(0,reverseAt).find(isRelease);
 const reuse=first&&p.find(x=>x.t>first.t&&x.choice.ranked&&x.choice.evidence?.verb===newVerb&&x.choice.evidence?.event>=first.r.completion.eventId&&x.r.request.targetId!==first.r.request.targetId&&isRelease(x));
 return {preDiscovery:!!firstPre,firstNew:first?.t??null,releaseCount:p.filter(isRelease).length,oldAttempts,reuse:reuse?.t??null};
}
function matched(seed,law,trace){
 // Gate is evaluation-only: after real prior release of old rule and natural
 // discovery of new effect, compare an actual memory-selected new contact.
 const before=trace.slice(0,reverseAt).find(isRelease),first=post(trace).find(isRelease);
 if(!before)return {status:'no-old-discovery'};
 if(!first)return {status:'no-new-discovery'};
 const gate=trace.find(x=>x.t>first.t&&x.choice.ranked&&x.choice.evidence?.verb===opposite(law)&&x.choice.evidence?.event>=first.r.completion.eventId&&x.r.request.targetId!==first.r.request.targetId&&isRelease(x));
 if(!gate)return {status:'no-qualifying-choice'};
 const alternatives={};
 for(const mode of ['oldest','native']){
  const w=newWorkbench(seed,law,{reverseAt}),l=createLearner(w.actor),attempts=[];
  for(const x of trace.slice(0,gate.t-1)){
   const menu=optionalMenu(w,attempts,x.t,seed);a.deepEqual(menu,x.menu);
   const r=w.act(x.r.request);a.deepEqual(r,x.r);
   a.deepEqual(l.receive(r),x.record);attempts.push({actorId:w.actor,action:r.request});
  }
  const menu=optionalMenu(w,attempts,gate.t,seed);a.deepEqual(menu,gate.menu);
  const views=w.observe().objects;const c=l.choose(menu,views,mode);const r=w.act(menu[c.selected].action);
  a.deepEqual(r.start,gate.r.start);a.ok(r.completion.result.ok&&r.completion.result.durationSeconds>0);
  alternatives[mode]={request:r.request,release:r.completion.result.code==='loose_disc',result:r.completion.result.code};
 }
 const both=Object.values(alternatives).every(x=>!x.release);
 const one=Object.values(alternatives).some(x=>!x.release);
 return {status:both?'both-counterfactuals-no-release':one?'one-counterfactual-no-release':'both-counterfactuals-release',gate:gate.t,firstOld:before.t,firstNew:first.t,newVerb:gate.r.request.type,alternatives};
}
const result={turn:[],press:[]},steady={};
for(const law of ['turn','press']){
 for(const seed of seeds){
  const modes=Object.fromEntries(['adaptive','oldest','native'].map(m=>[m,simulate(seed,law,m)]));
  result[law].push({seed,...Object.fromEntries(Object.entries(modes).map(([m,r])=>[m,stats(r,law)])),matched:matched(seed,law,modes.adaptive)});
 }
 const sum={};
 for(const mode of ['adaptive','oldest','native']){
  sum[mode]=seeds.reduce((s,seed)=>s+simulate(seed,law,mode,{reverse:false}).filter(isRelease).length,0);
 }
 steady[law]=sum;
}
const summary={};
for(const law of ['turn','press']){
 const rows=result[law];summary[law]={matched:{},modes:{}};
 for(const r of rows)summary[law].matched[r.matched.status]=(summary[law].matched[r.matched.status]??0)+1;
 for(const m of ['adaptive','oldest','native']){
  const vals=rows.map(r=>r[m]);summary[law].modes[m]={preDiscovery:vals.filter(v=>v.preDiscovery).length,newDiscovery:vals.filter(v=>v.firstNew!=null).length,reuse:vals.filter(v=>v.reuse!=null).length,releases:vals.reduce((s,v)=>s+v.releaseCount,0),oldAttempts:vals.reduce((s,v)=>s+v.oldAttempts,0)};
 }
}
writeFileSync('results.json',JSON.stringify({summary,steady,result},null,2)+'\n');
console.log(JSON.stringify({summary,steady},null,2));
