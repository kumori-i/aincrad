import fs from 'node:fs';import a from 'node:assert/strict';import {predictStateDistribution} from './distribution.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2])),scopes=new Map(),dims=Object.keys(j.bodySamples[0].body).filter(d=>d!=='activity');a.equal(j.seconds,960);a.equal(j.proofDiagnostics.length,0);
const blank=()=>({n:0,changed:0,unknown:0,score:{persistence:0,base:0,learned:0},changedScore:{persistence:0,base:0,learned:0},unchangedScore:{persistence:0,base:0,learned:0},proposed:0,correct:0,wrong:0});
const overall=blank(),byActor={},byDimension={},forecasts=[];
function accum(t,p,actual){let idx=p.states.indexOf(actual);if(idx<0){idx=p.states.indexOf(null);t.unknown++;}const changed=Number(actual!==p.states[0]);t.n++;t.changed+=changed;
 for(const k of Object.keys(t.score)){a.ok(Math.abs(p[k].reduce((s,x)=>s+x,0)-1)<1e-10);const loss=p[k].reduce((s,x,i)=>s+(x-Number(i===idx))**2,0);t.score[k]+=loss;t[changed?'changedScore':'unchangedScore'][k]+=loss;}
 if(p.candidate!==null){t.proposed++;if(p.candidate===actual)t.correct++;else t.wrong++;}
}
for(const r of j.bodySamples){
 const k=JSON.stringify([r.actor,r.epoch]);let s=scopes.get(k);if(!s){s={past:[],pending:[],last:null};scopes.set(k,s);}
 const now=r.t/60;if(r.lifecycle!=='AWAKE'||s.last!==null&&now-s.last!==10){s.past=[];s.pending=[];s.last=null;}if(r.lifecycle!=='AWAKE')continue;
 const forecast=Object.fromEntries(dims.map(d=>[d,predictStateDistribution(r.body[d],s.past.filter(p=>p.end<now).map(p=>({from:p.body[d],after:p.after[d]})))]));
 for(const p of s.pending.filter(x=>now-x.at===30)){
  for(const d of dims){const pred=p.forecast[d],actual=r.body[d];for(const t of [overall,byActor[r.actor]??=blank(),byDimension[d]??=blank()])accum(t,pred,actual);if(pred.candidate!==null)forecasts.push({actor:r.actor,epoch:r.epoch,at:p.at,ended:now,dimension:d,from:pred.states[0],candidate:pred.candidate,actual,p:pred.learned[pred.states.indexOf(pred.candidate)]});}
  s.past.push({body:p.body,after:r.body,end:now});if(s.past.length>256)s.past.shift();
 }
 s.pending=s.pending.filter(p=>now-p.at<30);s.pending.push({at:now,body:Object.fromEntries(dims.map(d=>[d,r.body[d]])),forecast});s.last=now;
}
const result={metrics:overall,byActor,byDimension,forecasts};fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({metrics:overall,forecasts},null,2));
