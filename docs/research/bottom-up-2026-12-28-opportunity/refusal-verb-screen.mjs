import fs from 'node:fs';import a from 'node:assert/strict';
const j=JSON.parse(fs.readFileSync('summary.json')),rows=j.choices,results=[],stats={};
const count=k=>stats[k]=(stats[k]??0)+1;
for(const [index,current] of rows.entries()){
 if(!current.allowed||!current.visibleStationary||!current.appearance||!current.alternate)continue;
 if(rows.slice(0,index).some(x=>x.dir===current.dir&&x.i===current.i&&x.actor===current.actor&&x.epoch===current.epoch&&x.scene===current.scene&&x.t<current.t&&x.action.type===current.action.type&&x.action.targetId===current.action.targetId))continue;
 const history=rows.slice(0,index).filter(x=>x.dir===current.dir&&x.i===current.i&&x.actor===current.actor&&x.epoch===current.epoch&&x.scene===current.scene&&x.t<current.t&&current.t-x.t<=3600&&x.action.type===current.action.type&&x.appearance===current.appearance&&x.visibleStationary&&x.inventoryCount===current.inventoryCount);
 // Never consult current admission/outcome to form a tentative expectation.
 if(history.some(h=>h.admitted))continue;
 const refusals=history.filter(h=>h.rejected&&h.action.targetId!==current.action.targetId&&typeof h.code==='string');
 const codes=Object.groupBy(refusals,h=>h.code);
 const supported=Object.entries(codes).filter(([k,v])=>new Set(v.map(x=>x.action.targetId)).size>=2);
 if(supported.length!==1)continue;
 const [code,proof]=supported[0];a.ok(proof.every(x=>x.t<current.t));
 const predicted={dir:current.dir,i:current.i,t:current.t,actor:current.actor,verb:current.action.type,target:current.action.targetId,appearance:current.appearance,code,prior:proof.map(x=>({target:x.action.targetId,t:x.t})),alternate:current.alternate,routeAlternatives:current.routes.length};
 const actual=current.rejected&&current.code===code?'same-rejection':current.admitted?'false-refusal':current.rejected?'different-rejection':'unknown';
 count(actual);results.push({...predicted,actual,actualCode:current.code});
}
const summary={stats,results};fs.writeFileSync('refusal-verb-summary.json',JSON.stringify(summary,null,2)+'\n');console.log(stats,results.map(r=>[r.dir,r.i,r.actor,r.t,r.verb,r.target,r.code,r.actual,r.alternate.type,r.routeAlternatives]));
