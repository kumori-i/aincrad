import fs from 'node:fs';import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex'),read=p=>JSON.parse(fs.readFileSync(p));
const files=['state-transitions-first.json','state-transitions-holdout.json','transition-forecasts-first.json','transition-forecasts-holdout.json','prerequisite-first.json','prerequisite-holdout.json','retention-opportunities-first.json','retention-opportunities-holdout.json'];
const out={hashes:Object.fromEntries(files.map(p=>[p,hash(fs.readFileSync(p))])),transitions:[],forecasts:[],composition:[],retention:[]};
for(const p of files){const d=read(p);
 if(p.startsWith('state-transitions'))out.transitions.push({checks:d.checks,results:d.results.map(x=>({seed:x.seed,stats:x.stats,reasons:x.reasons,observations:x.observed.length,success:x.observed.filter(r=>r.ok).length,fail:x.observed.filter(r=>!r.ok).length,gate:x.gate}))});
 else if(p.startsWith('transition-forecasts'))out.forecasts.push({checks:d.checks,results:d.result.map(x=>({seed:x.seed,stats:x.stats}))});
 else if(p.startsWith('prerequisite'))out.composition.push({checks:d.checks,results:d.out.map(x=>({summary:x.summary,continuations:x.continuations}))});
 else out.retention.push(d);
}
fs.writeFileSync(process.argv[2],JSON.stringify(out,null,2)+'\n');
