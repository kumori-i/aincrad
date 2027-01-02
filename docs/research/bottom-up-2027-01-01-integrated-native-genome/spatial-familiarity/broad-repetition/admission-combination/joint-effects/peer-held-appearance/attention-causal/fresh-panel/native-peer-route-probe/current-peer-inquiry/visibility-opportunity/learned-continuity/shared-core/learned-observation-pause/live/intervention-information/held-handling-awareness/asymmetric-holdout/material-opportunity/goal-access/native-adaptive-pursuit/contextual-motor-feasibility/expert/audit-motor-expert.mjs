// Chronological native audit: compare the exact two model replay outputs
// backed by independently attested paid motor receipts. For one initial
// segment per completed action, use only earlier individual's accuracy.
import a from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';
import {createMotorExpert,motorForecasts,MOTOR_EXPERT_NAMES} from './motor-expert-judgment.mjs';
const x=JSON.parse(readFileSync(process.argv[2])),y=JSON.parse(readFileSync(process.argv[3]));
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
eq(x.summary.site,y.summary.site);eq(x.proof,y.proof);eq(x.records,y.records);
const replays=new Map(y.forecasts.map(f=>[f.actor+'|'+f.event+'|'+f.index,f])),proofs=new Map(x.proof.map(f=>[f.scope.actor+'|'+f.motor.event,f])),models=new Map(),rows=[];
const counters=()=>({correct:0,wrong:0,abstain:0});
function port(scope){const k=JSON.stringify(scope);if(!models.has(k)){let permit=null;const m=createMotorExpert(scope,(_,r)=>r===permit?r:null);models.set(k,{m,record(r){permit=r;try{return m.observe(r)}finally{permit=null;}}});}return models.get(k);}
const initial=x.forecasts.filter(f=>f.index===0&&f.label!==null).sort((a,b)=>a.at-b.at);
for(const f of initial){const g=replays.get(f.actor+'|'+f.event+'|0'),w=proofs.get(f.actor+'|'+f.event);ok(g&&w);eq(f.label,g.label);eq(f.context,g.context);eq(f.scope,g.scope);eq(w.scope,f.scope);eq(w.motor.event,f.event);const fs=motorForecasts(f.pred,g.pred);
 const t=Math.round(f.at*60),end=Math.round(w.motor.endAt*60),p=port(f.scope);
 ok(end>t);const expected=p.m.read(t,fs);const truth=f.label===1?'reached':'blocked';
 const r={...f.scope,authority:false,provenance:'own-completed-categorical-calibration',truth,event:f.event,startTick:t,recognizedTick:end,paid:f.paid,forecasts:fs};
 const accepted=p.record(r);eq(accepted.reason,'retained-own-categorical-calibration');
 rows.push({actor:f.actor,event:f.event,at:f.at,truth,predictions:fs,selected:expected.selected,label:expected.label,selection:expected,receipt:r});
}
const stats=Object.fromEntries([...MOTOR_EXPERT_NAMES,'adaptive'].map(k=>[k,counters()])),selected={};
for(const r of rows){for(const f of r.predictions)stats[f.name][f.label===null?'abstain':f.label===r.truth?'correct':'wrong']++;stats.adaptive[r.label===null?'abstain':r.label===r.truth?'correct':'wrong']++;selected[r.selected]=(selected[r.selected]??0)+1;}
const result={seed:x.summary.site,checks,initial:rows.length,stats,selected,rows};
writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({seed:result.seed,checks,initial:result.initial,stats,selected}));
