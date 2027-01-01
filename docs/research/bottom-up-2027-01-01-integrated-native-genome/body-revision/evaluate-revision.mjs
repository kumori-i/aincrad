import fs from 'node:fs';import a from 'node:assert/strict';import {predictStateDistribution} from './distribution.mjs';import {createOwnBodyForecast} from './own-body-forecast.mjs';import {createOwnBodySurprise} from './own-body-surprise.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2])),rows=j.bodyContextSamples??j.bodySamples.map(r=>({actor:r.actor,epoch:r.epoch,lifecycle:r.lifecycle,at:r.t/60,body:Object.fromEntries(Object.entries(r.body).filter(([k])=>k!=='activity'))})),ds=Object.keys(rows[0].body),scopes=new Map(),key=x=>JSON.stringify(x);let checks=0;
const blank=()=>({n:0,changed:0,base:0,recent:0,revision:0,recentCount:0,revisionCount:0,revisionBase:0,revisionLoss:0,better:0,worse:0,tied:0});
const total=blank(),nonoverlap=blank(),byActor={},byDimension={},gates=[];
const brier=(z,p,actual)=>{let i=z.states.indexOf(actual);if(i<0)i=z.states.indexOf(null);return p.reduce((s,x,k)=>s+(x-Number(k===i))**2,0);};
function accum(t,z,actual){const b=brier(z,z.learned,actual),r=brier(z,z.recent,actual),v=brier(z,z.revision,actual);t.n++;t.changed+=Number(actual!==z.states[0]);t.base+=b;t.recent+=r;t.revision+=v;if(z.recentCount>=3)t.recentCount++;if(z.revisionCount>=3){t.revisionCount++;t.revisionBase+=b;t.revisionLoss+=v;if(v<b-1e-12)t.better++;else if(v>b+1e-12)t.worse++;else t.tied++;}}
for(const q0 of rows){const k=key([q0.actor,q0.epoch]);let s=scopes.get(k);if(!s){const session='revision-audit';s={session,seq:0,forecast:createOwnBodyForecast(q0.actor,session,q0.epoch,ds,(_,r)=>r),surprise:createOwnBodySurprise(q0.actor,session,q0.epoch,(_,r)=>r),past:[],triggers:new Map(),pending:new Map(),last:null};scopes.set(k,s);}
 const q={actor:q0.actor,session:s.session,epoch:q0.epoch,sequence:++s.seq,at:q0.at,lifecycle:q0.lifecycle,body:q0.body};
 if(q.lifecycle!=='AWAKE'||s.last!==null&&q.at-s.last!==10){s.past=[];s.triggers.clear();s.pending.clear();s.last=null;}
 const v=s.forecast.observe(q);a.ok(v);checks++;
 if(v.forecast){
  const estimates={};for(const d of ds){
   const past=s.past.filter(x=>x.ended<q.at),from=q.body[d],{candidate,...z}=predictStateDistribution(from,past.map(x=>({from:x.before[d],after:x.after[d]})));a.deepEqual(v.forecast.estimates[d],z);checks++;
   const same=past.filter(x=>x.before[d]===from),recent=same.filter(x=>x.at>=q.at-180),trigger=s.triggers.get(key([d,from])),after=trigger!==undefined&&q.at-trigger<=180?same.filter(x=>x.at>=trigger):[];
   const mix=r=>r.length>=3?z.states.map((label,i)=>(r.filter(x=>x.after[d]===label).length+4*z.learned[i])/(r.length+4)):z.learned;
   estimates[d]={...z,recent:mix(recent),revision:mix(after),recentCount:recent.length,revisionCount:after.length,trigger:trigger??null};
  }
  s.pending.set(q.at,estimates);
  for(const r of v.resolved){const pending=s.pending.get(r.at);a.ok(pending);checks++;
   for(const d of ds){const z=pending[d],actual=r.after[d];for(const t of [total,byActor[q.actor]??=blank(),byDimension[d]??=blank()])accum(t,z,actual);if(r.at%30===0)accum(nonoverlap,z,actual);
    if(z.revisionCount>=3)gates.push({actor:q.actor,epoch:q.epoch,dimension:d,at:r.at,ended:r.ended,from:r.before[d],actual,trigger:z.trigger,count:z.revisionCount,baseLoss:brier(z,z.learned,actual),revisionLoss:brier(z,z.revision,actual)});
   }
   s.past.push({at:r.at,ended:r.ended,before:r.before,after:r.after});if(s.past.length>256)s.past.shift();s.pending.delete(r.at);
  }
  s.last=q.at;
 }
 const events=s.surprise.observe({...q,resolved:v.resolved});a.ok(events);checks++;
 for(const e of events.events)if(e.type==='unexpected-known-transition')s.triggers.set(key([e.dimension,e.from]),e.at);
}
const result={checks,total,nonoverlap,byActor,byDimension,gates};fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,total,nonoverlap},null,2));
