import a from 'node:assert/strict';import {createOwnActivityConditionedForecast,OWN_ACTIVITY_FORECAST_RULES as R} from './own-activity-conditioned-forecast.mjs';import {createOwnBodyForecast} from './own-body-forecast.mjs';
const mk=()=>createOwnActivityConditionedForecast('A','s',0,['energy','hunger'],(_,x)=>x),m=mk(),base=createOwnBodyForecast('A','s',0,['energy','hunger'],(_,x)=>x);
let checks=0,selected=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;},ok=x=>{a.ok(x);checks++;};
const q=(i,activity='work',energy='low',extra={})=>({actor:'A',session:'s',epoch:0,sequence:i,at:i*10,lifecycle:'AWAKE',body:{energy,hunger:'content',activity},...extra});
eq(m.observe(q(1,'',{foo:'x'})),null);eq(m.observe(q(1,'work','low',{actor:'B'})),null);eq(m.observe(q(1,'work','low',{session:'other'})),null);
for(let i=1;i<=160;i++){
 const block=Math.floor((i-1)/4),phase=(i-1)%4,act=block%2?'rest':'work',energy=phase<3?'low':act==='work'?'depleted':'steady',x=q(i,act,energy),before=m.inspect(),p=m.observe(x),z=base.observe(x);ok(p);eq(p.baseline,z);
 for(const k of ['energy','hunger']){const e=p.forecast.estimates[k],hist=before.filter(r=>r.ended<x.at&&r.before[k]===x.body[k]&&r.activity===act);eq(e.matchedCount,hist.length);ok(Math.abs(e.context.reduce((a,b)=>a+b,0)-1)<1e-9);ok(e.context.every(v=>v>=0&&v<=1));if(e.choice==='context'){ok(e.comparisonCount>=R.minNonoverlap);ok(e.priorComparison.context<e.priorComparison.baseline);selected++;}else eq(e.selected,e.baseline);}
 eq(m.baselineInspect(),base.inspect());
}
ok(selected>0);eq(m.observe(q(160)),null);const copy=m.inspect();copy[0].activity='bad';ok(m.inspect()[0].activity!=='bad');
let p=m.observe(q(162));eq(p.forecast.estimates.energy.matchedCount,0);eq(m.inspect().length,0);
p=m.observe(q(163,'rest','low',{lifecycle:'RECOVERING'}));eq(p.forecast,null);eq(m.inspect(),[]);
p=m.observe(q(164));eq(p.forecast.estimates.energy.matchedCount,0);m.close();eq(m.observe(q(165)),null);eq(m.inspect(),[]);
console.log(checks+' activity-conditioned forecast guards passed; synthetic context selections '+selected);
