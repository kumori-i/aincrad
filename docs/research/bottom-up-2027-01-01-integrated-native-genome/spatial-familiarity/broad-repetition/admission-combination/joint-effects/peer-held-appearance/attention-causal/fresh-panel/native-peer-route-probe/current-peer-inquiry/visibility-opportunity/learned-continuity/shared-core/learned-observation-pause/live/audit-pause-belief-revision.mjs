// Rebuild actual private live observation predictions immediately before
// and after the first matched pause gate. No reward or hindsight: only
// training recognized strictly before each real optional query enters.
import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnObservedWindowPredictor} from './own-observed-window-predictor.mjs';
const [proof,...runs]=process.argv.slice(3).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),out=[];
for(const d of runs){if(!proof.gate)continue;const g=proof.gate,x=d.observedChangeLive.find(z=>same(z.scope,g.scope));ok(x);const q0=x.queries.find(q=>q.t===g.t);ok(q0);eq(q0.prediction.general.p,g.choice.forecast.general);eq(q0.prediction.coarse.p,g.choice.forecast.conditioned);
 const newEvidence=x.training.find(r=>r.startTick>g.t&&r.context.coarse===q0.context.coarse&&r.eventOccurred===false);ok(newEvidence);
 const q1=x.queries.find(q=>q.t>newEvidence.recognizedTick&&q.context.coarse===q0.context.coarse);if(!q1){out.push({arm:d.pauseArm,reason:'no-later-same-context-query',newEvidence});continue;}
 let permit=null;const m=createOwnObservedWindowPredictor(g.scope,300,(_,r)=>r===permit?r:null);let i=0;
 function before(q){while(i<x.training.length&&x.training[i].recognizedTick<q.t){const r=x.training[i++];permit=r;eq(m.receive(r).reason,'retained-own-observed-window');permit=null;}
  const p=m.predict({...g.scope,source:newEvidence.source,t:q.t,observed:true,context:q.context});eq(p,q.prediction);return p;}
 const a0=before(q0),count0=i,a1=before(q1),added=x.training.slice(count0,i);ok(added.includes(newEvidence));out.push({arm:d.pauseArm,before:{at:q0.at,context:q0.context,probability:a0.coarse.p,count:a0.coarse.count,general:a0.general},after:{at:q1.at,context:q1.context,probability:a1.coarse.p,count:a1.coarse.count,general:a1.general},addedOwnWindows:added,authority:false});
}
const result={checks,authority:false,seed:proof.seed,interpretation:'actual earlier own observer windows revise the private sensory forecast; no causal attribution to the pause and no reward',out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:proof.seed,out:out.map(({addedOwnWindows,...x})=>({...x,added:addedOwnWindows?.length}))}));
