import fs from 'node:fs';import a from 'node:assert/strict';
const out=[];
for(const f of process.argv.slice(3)){const d=JSON.parse(fs.readFileSync(f));a.equal(d.needArm,'withheld');a.equal(d.plannedSeconds,1440);a.equal(d.proofDiagnostics.length,0);a.equal(d.ecologyValidation.accepted,true);const gates=d.needQueries.filter(x=>x.reason==='eligible');out.push({seed:d.site.ecologySeed,counts:d.needCounts,queries:d.needQueries.length,gates:gates.map(q=>({actor:q.actor,t:q.t,at:q.entry.at,needs:q.z.needs,base:q.z.base.action,choice:q.z.choice.action}))});}
fs.writeFileSync(process.argv[2],JSON.stringify({authority:false,out},null,2)+'\n');console.log(JSON.stringify(out));
