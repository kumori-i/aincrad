import fs from 'node:fs';import {createHash} from 'node:crypto';
const raw=fs.readFileSync('feature-compact.json'),j=JSON.parse(raw);
const s={...j,fullCompactSha256:createHash('sha256').update(raw).digest('hex'),sites:j.sites.map(x=>({dir:x.dir,i:x.i,file:x.file,group:x.group,inputHash:x.inputHash,stats:x.stats,all:{n:x.sets.all.n,baseline:x.sets.all.hierarchical,adaptive:x.sets.all.featureAdaptive,fixed:x.sets.all.featureFixed},partial:{n:x.sets.partial.n,baseline:x.sets.partial.hierarchical,adaptive:x.sets.partial.featureAdaptive}}))};
fs.writeFileSync('summary.json',JSON.stringify(s,null,2)+'\n');
