// Independent after-prediction analysis. Private peer receipt only validates
// where the tentative visible-source guess failed, never enters a decision.
import fs from 'node:fs';import a from 'node:assert/strict';
const [d,report]=process.argv.slice(2,4).map(x=>JSON.parse(fs.readFileSync(x)));const row=report.out.find(x=>x.stats.seed===d.site.ecologySeed),results=[];
for(const x of row.forecasts.filter(x=>x.sourceValidation)){
 const g=x.sourceValidation.ground;if(!g)continue;
 const prior=d.chainReceipts.filter(y=>y.record.actor===x.actor&&y.record.recognizedAt<x.at).map(y=>y.record),by={};
 for(const r of prior){const z=by[r.effect]??={targets:new Set(),delays:[]};z.targets.add(r.outputTarget);z.delays.push(r.recognizedAt-r.sampledAt);}
 const priorRanges=Object.fromEntries(Object.entries(by).map(([effect,v])=>[effect,{distinctTargets:v.targets.size,n:v.delays.length,low:Math.min(...v.delays),high:Math.max(...v.delays)}]));
 const actualDelay=g.recognizedAt-g.sampledAt,actualOffset=x.at-g.sampledAt;
 const inside=actualOffset>=x.hypothesis.low&&actualOffset<=x.hypothesis.high;
 const witness=d.expressionWitnesses.some(w=>w.actor===x.actor&&w.peer===x.peer&&w.sourceTarget===g.target&&Math.abs(w.at-g.sampledAt)<=1/60+1e-7);
 if(x.sourceValidation.correct)a.ok(inside&&witness);
 const failure=!x.sourceValidation.correct?(inside?(witness?'different-visible-receipt':'in-range-unseen-actual-source'):'outside-personal-observed-delay-range'):null;
 results.push({at:x.at,actor:x.actor,peer:x.peer,guessCorrect:x.sourceValidation.correct,actualEffect:g.effect,actualDelay,actualOffset,priorRanges,proposedRange:[x.hypothesis.low,x.hypothesis.high],inside,actualSourceVisibleWitness:witness,coverage:x.sourceValidation.sampledPeerCoverage,diagnostic:failure});
}
const out={seed:d.site.ecologySeed,results,conclusion:'Temporal uniqueness is not causal identity. A broad visible body-relief category permits unobserved effect delays, and source visibility can be incomplete. No timing retuning or action authority.'};
fs.writeFileSync(process.argv[4],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
