import fs from 'node:fs';import a from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync(p));const report=read('context-causal-results.json'),records=[];
for(const [mode,k] of [['context-active','context'],['attention-active','unregulated']]){
 const j=read('fresh/fresh-'+mode+'-3.json'),p=report.first[k].proof;
 const own=j.accepted.find(x=>x.actor===p.actor&&x.event===p.event&&x.t===report.first[k].endTick);
 a(own);a.equal(own.target,p.target);a.equal(own.verb,p.motor);a.equal(own.kind,'change');
 const context=j.contextAccepted.find(x=>x.actor===p.actor&&x.event===p.event&&x.t===report.first[k].endTick);
 a(context);a.equal(context.target,p.target);a.equal(context.motor,p.motor);a.equal(context.sequence,p.sequence);
 records.push({mode,own,context});
}
const out={checks:16,records};fs.writeFileSync('context-retention-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks:out.checks,records:records.length}));
