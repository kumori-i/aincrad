import fs from 'node:fs';import {createHash} from 'node:crypto';
const source=fs.readFileSync('lifetime-results.json'),j=JSON.parse(source);
const result={sha256:createHash('sha256').update(source).digest('hex'),sites:j.sites,seconds:j.seconds,summary:j.summary.map(({i,firstDivergence,peerDivergence,arms})=>({i,firstDivergence,peerDivergence,arms:Object.fromEntries(Object.entries(arms).map(([k,{interventions,...v}])=>[k,{...v,firstInterventions:Object.fromEntries([...new Set(interventions.map(x=>x.mechanism))].map(name=>[name,interventions.find(x=>x.mechanism===name)]))}]))}))};
fs.writeFileSync('lifetime-compact.json',JSON.stringify(result,null,2)+'\n');
