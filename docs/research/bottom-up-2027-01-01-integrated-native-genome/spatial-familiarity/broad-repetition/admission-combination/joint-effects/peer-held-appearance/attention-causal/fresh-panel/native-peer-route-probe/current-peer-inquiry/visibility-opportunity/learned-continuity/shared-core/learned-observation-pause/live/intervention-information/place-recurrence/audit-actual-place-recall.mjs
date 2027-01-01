import fs from 'node:fs';import a from 'node:assert/strict';const d=JSON.parse(fs.readFileSync(process.argv[3]));let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),out=[];
eq(d.proofDiagnostics.length,0);const cell=p=>JSON.stringify([Math.floor(p.x/200),Math.floor(p.y/200)]);
for(const z of d.placeSensoryLive){const candidates=z.menuForecasts.flatMap(q=>q.candidates.filter(c=>c.forecast.conditioned.witnessed>0).map(c=>({q,c})));
 if(!candidates.length)continue;
 const {q,c}=candidates[0],earlier=z.completed.filter(r=>r.recognizedTick<q.t).slice(-64),own=earlier.filter(r=>!r.entrySourceVisible&&r.cell===c.forecast.cell),witnessed=own.filter(r=>r.eventOccurred);
 eq(own.length,c.forecast.conditioned.count);eq(witnessed.length,c.forecast.conditioned.witnessed);ok(witnessed.length>0);
 const records=witnessed.map(r=>{const fs=d.frames.filter(f=>f.actor===z.scope.actor&&f.epoch===z.scope.epoch&&f.scene===z.scope.scene&&f.t>=r.entryTick&&f.t<=r.recognizedTick);eq(fs.length,z.horizon/15+1);eq(!!fs[0].peer?.id,false);ok(fs.every((f,i)=>f.awake&&cell(f.position)===r.cell&&(!i||f.t-fs[i-1].t===15)));const first=fs.find(f=>f.peer?.id);ok(first);return {entry:r.entryTick,recognized:r.recognizedTick,cell:r.cell,firstPersonallyVisibleSourceTick:first.t};});
 const m=d.menus.find(x=>x.view.actor===z.scope.actor&&x.t===q.t);ok(m);eq(m.trace.choices[c.index].action,c.action);eq(m.actual,q.actual);eq(c.selected,c.index===m.trace.selected);eq(c.selected,false);
 const prev=d.frames.findLast(x=>x.actor===z.scope.actor&&x.epoch===z.scope.epoch&&x.scene===z.scope.scene&&x.t<q.t);ok(prev);eq(!!prev.peer?.id,false);eq(prev.position,m.view.position);const body=d.menuBodies.find(x=>x.actor===z.scope.actor&&x.t===q.t);ok(body);
 out.push({actor:z.scope.actor,horizon:z.horizon,recorded:records,recallTick:q.t,recallAt:q.t/60,forecast:c.forecast,actualExistingAlternative:c.action,actualSelected:m.actual,body:body.body,bodySafe:q.bodySafe,rankClear:q.rankClear,positiveAlternativeQueries:candidates.length});
}
const result={checks,authority:false,seed:d.site.ecologySeed,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
