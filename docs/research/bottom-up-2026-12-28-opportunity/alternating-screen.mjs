import fs from 'node:fs';
import a from 'node:assert/strict';
const data=JSON.parse(fs.readFileSync('summary.json')),rows=data.choices,motor=new Set(['grasp','pull','strike']),base=new Set(['inspect_object',...motor]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const candidates=[],first=new Map();
for(const [i,r] of rows.entries()){
 if(!r.allowed||!base.has(r.action.type)||!r.visibleStationary||!r.routes.length)continue;
 const history=rows.slice(0,i).filter(x=>x.dir===r.dir&&x.i===r.i&&x.actor===r.actor&&x.epoch===r.epoch&&x.scene===r.scene&&x.t<r.t&&r.t-x.t<=1800&&x.action.targetId===r.action.targetId&&motor.has(x.action.type));
 const past=history.slice(-2);
 if(past.length!==2||new Set(past.map(x=>x.action.type)).size!==2||past.some(x=>x.category!=='unchanged'||!Number.isFinite(x.paidSeconds)||x.paidSeconds<=0||!Number.isSafeInteger(x.endTick)||x.endTick>=r.t||!same(x.position,r.position)||!same(x.endObservation,r.sourceObservation)))continue;
 const target=r.routes.slice().sort((a,b)=>a.gap-b.gap||a.index-b.index)[0];a.ok(target.progress>20&&target.left>80);
 const candidate={dir:r.dir,i:r.i,actor:r.actor,t:r.t,at:r.at,base:r.action,baseActualOutcome:r.category,baseActualCode:r.code,prior:past.map(x=>({t:x.t,end:x.endTick,verb:x.action.type,paid:x.paidSeconds})),target};
 candidates.push(candidate);const key=r.dir+'|'+r.i;if(!first.has(key))first.set(key,candidate);
}
const summary={candidates,first:[...first.values()]};fs.writeFileSync('alternating-summary.json',JSON.stringify(summary,null,2)+'\n');console.log('candidates',candidates.length,'first',summary.first);
