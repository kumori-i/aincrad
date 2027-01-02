import a from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {createOwnSensoryArrivalExpectation} from './own-sensory-arrival-expectation.mjs';import {attestNativeMotor} from './native-motor-feasibility-port.mjs';
const d=JSON.parse(readFileSync(process.argv[2]));let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),queue=[],ports=new Map(),forecasts=[],skipped={};
const inc=(x,k)=>x[k]=(x[k]??0)+1;
function port(s){const k=JSON.stringify(s);if(!ports.has(k)){let permit=null,q=null;const m=createOwnSensoryArrivalExpectation(s,(_,e)=>e===permit?e:null,(_,e)=>e===q?e:null);ports.set(k,{record(r){permit=r;try{return m.receive(r)}finally{permit=null}},query(x){q={...s,authority:false,...x};try{return m.query(q)}finally{q=null}}});}return ports.get(k);}
for(const p of d.proof){const r=attestNativeMotor(p.scope,p.begin,p.dispatch,p.completion,p.motor,p.payment);ok(r);const raw=p.motor,transitions=[];
 for(const s of raw.segments){if(!s.advanced){inc(skipped,'not-reached');continue;}const next=raw.segments.find(x=>x.index===s.index+1);if(!next){inc(skipped,'no-continuous-next-paid-contact');continue;}
  if(!s.context.terrain||dist(next.context.start,s.context.target)>=3||next.context.at<s.reachedAt||next.context.at-s.reachedAt>.25+1e-7){inc(skipped,'uncertain-continuity-or-cue');continue;}
  // Use actual native observation stamps. Segment paid duration was
  // independently bound to the entire action receipt, so do not invent
  // a sub-frame start time by subtracting a nominal integration interval.
  const x={index:s.index,target:JSON.stringify(s.context.target),cue:s.context.terrain,from:s.context.ground,felt:next.context.ground,startAt:s.context.at,arrivedAt:s.reachedAt,feltAt:next.context.at,paid:s.paid};
  if(x.startAt<r.startedAt||x.arrivedAt<=x.startAt||x.feltAt>r.endedAt){inc(skipped,'uncertain-clock');continue;}
  transitions.push(x);queue.push({kind:'query',at:s.context.at,scope:p.scope,x,r});
 }
 if(transitions.length)queue.push({kind:'record',at:r.endedAt,scope:p.scope,r:{...p.scope,event:r.event,startedAt:r.startedAt,endedAt:r.endedAt,transitions}});
}
const pending=new Map();queue.sort((a,b)=>a.at-b.at||(a.kind===b.kind?0:a.kind==='query'?-1:1));for(const e of queue){const p=port(e.scope),k=x=>e.scope.actor+'|'+e.r.event+'|'+x.index;if(e.kind==='query'){const x=e.x,z=p.query({target:x.target,cue:x.cue,from:x.from,at:e.at});eq(z.reason,'own-prior-sensory-expectation');pending.set(k(x),z);}else{const z=p.record(e.r);eq(z.reason,'retained-contact-sensations');for(const x of e.r.transitions){const pred=pending.get(k(x));ok(pred);forecasts.push({actor:e.scope.actor,event:e.r.event,...x,forecast:pred});pending.delete(k(x));}}}
eq(pending.size,0);const metrics={},perActual={};
for(const v of ['general','cue','context']){const stats={correct:0,wrong:0,abstain:0};for(const x of forecasts){const label=x.forecast[v].label,klass=label===null?'abstain':label===x.felt?'correct':'wrong';inc(stats,klass);const k=x.felt;if(!perActual[k])perActual[k]={};if(!perActual[k][v])perActual[k][v]={correct:0,wrong:0,abstain:0};inc(perActual[k][v],klass);}metrics[v]=stats;}
const out={seed:d.summary.site,checks,transitions:forecasts.length,skipped,metrics,perActual,forecasts};writeFileSync(process.argv[3],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({seed:out.seed,checks,transitions:out.transitions,skipped,metrics,perActual}));
