import fs from 'node:fs';import a from 'node:assert/strict';import {createBodyHorizon} from './horizon.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2])),rows=j.bodySamples;a.equal(j.seconds,960);a.equal(j.proofDiagnostics.length,0);
const dimensions=Object.keys(rows[0].body).filter(d=>d!=='activity');
const totals=()=>({n:0,changes:0,score:{persistence:0,general:0,state:0,dwell:0,history:0},changedScore:{persistence:0,general:0,state:0,dwell:0,history:0},unchangedScore:{persistence:0,general:0,state:0,dwell:0,history:0},directions:0,correct:0,wrong:0,actualUnchanged:0});
function accum(t,z,actual){const y=Number(actual!==z.from);t.n++;t.changes+=y;for(const k of Object.keys(t.score)){const p=k==='persistence'?0:z[k];a.ok(p>=0&&p<=1);const l=(p-y)**2;t.score[k]+=l;t[y?'changedScore':'unchangedScore'][k]+=l;}if(z.direction!==null){t.directions++;if(z.direction===actual)t.correct++;else{t.wrong++;if(!y)t.actualUnchanged++;}}}
const all=totals(),byDimension={},byActor={},directional=[],scope=new Map();let accepted=0,resolved=0,nonawake=0;
for(const b of rows){const {actor,epoch,lifecycle,body,t}=b;let m=scope.get(actor);if(!m||m.epoch!==epoch){m={epoch,model:createBodyHorizon(actor,epoch,dimensions)};scope.set(actor,m);}
 if(lifecycle!=='AWAKE'){m.model.reset();nonawake++;continue;}
 const before=m.model.inspect();a.ok(before.every(r=>r.ended<t/60));const p=m.model.observe({actor,epoch,lifecycle,body,at:t/60});a.ok(p);accepted++;
 for(const r of p.resolved){resolved++;for(const d of dimensions){const z=r.estimates[d],actual=r.dimensions[d].after;for(const o of [all,byDimension[d]??=totals(),byActor[actor]??=totals()])accum(o,z,actual);if(z.direction!==null)directional.push({actor,epoch,at:r.at,ended:r.ended,dimension:d,from:z.from,predicted:z.direction,actual,historyP:z.history,changes:z.changes});}}
}
const result={observations:rows.length,accepted,resolved,nonawake,dimensions,metrics:all,byDimension,byActor,directional};fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({observations:rows.length,accepted,resolved,metrics:all,directional},null,2));
