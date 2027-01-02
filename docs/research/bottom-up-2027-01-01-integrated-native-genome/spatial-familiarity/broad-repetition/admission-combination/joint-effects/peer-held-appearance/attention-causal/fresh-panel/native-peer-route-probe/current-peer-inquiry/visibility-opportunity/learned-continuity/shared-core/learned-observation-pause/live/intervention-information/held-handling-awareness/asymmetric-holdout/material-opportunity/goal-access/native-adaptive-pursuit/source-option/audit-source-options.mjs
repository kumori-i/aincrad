// Read-only existing-source alternative observation. No selected new source
// and no hidden type/reward. Compare actual old native fields separately.
import fs from 'node:fs';import a from 'node:assert/strict';
let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++},inc=(x,k)=>x[k]=(x[k]??0)+1,same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f));eq(d.accessArm,'shadow');eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const count={},reasons={},uncertain=[],actorCounts={};
 for(const o of d.accessOffers){eq(o.selected,0);ok(Array.isArray(o.query.sourceAlternatives));const q=o.query,b=actorCounts[o.actor]??={};inc(count,'offers');inc(b,'offers');const candidates=q.sourceAlternatives;for(const c of candidates){ok(c.source!==q.anchor.source&&c.goal!==q.goal);inc(reasons,c.reason);if(c.action){ok(c.successes>0&&c.position&&c.at<=q.at&&['current-local-native-acquisition','current-visible-native-route'].includes(c.reason));if(c.reason==='current-local-native-acquisition')eq(c.action.targetId,c.source);else eq(c.action.type,'move');}}
  const viable=candidates.filter(c=>c.action!==null);if(viable.length){inc(count,'any-current-known-source-alternative');inc(b,'any-current-known-source-alternative');}if(o.result.reason.startsWith('uncertain')||o.result.reason==='eligible-reassessment'){inc(count,'access-uncertain');inc(b,'access-uncertain');if(viable.length){inc(count,'uncertain-with-current-known-source-alternative');inc(b,'uncertain-with-current-known-source-alternative');}uncertain.push({actor:o.actor,t:o.t,at:q.at,goal:q.goal,anchor:q.anchor,body:o.body,signal:o.result.signal,reason:o.result.reason,viable,candidates});}
 }
 out.push({seed:d.site.ecologySeed,arm:d.phenotypeArm,seconds:d.plannedSeconds,count,reasons,actorCounts,uncertain});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,count:x.count,reasons:x.reasons,actors:x.actorCounts,firstViable:x.uncertain.find(y=>y.viable.length)??null}))}));
