import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const [j,old]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p)));
const skip=new Set(['bodyContextSamples','contextForecasts','contextReceipts','contextSurprises','interoceptiveBoundaries','denseBody','bodySurpriseSignals','routeQueries','routeMenus','routeFeedback','ecologySummary']);
// Distinct independent world instance UUIDs are deliberately random. The
// full exact comparison first failed only here; normalize this explicit
// path, not any behavior/event IDs. Validate same world ID within each run.
for(const r of [j,old]){
 const ids=r.final.map(n=>n.discovery.changeMemory.worldId);
 a.ok(ids.every(x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)));a.equal(new Set(ids).size,1);
 for(const n of r.final)n.discovery.changeMemory.worldId='validated-world-instance';
}
const keys=Object.keys(old).filter(k=>!skip.has(k));a.deepEqual(Object.keys(j).filter(k=>!skip.has(k)).sort(),[...keys].sort());
for(const k of keys)a.deepEqual(j[k],old[k],k);
const result={fields:keys.length,exact:keys,normalized:['final[*].discovery.changeMemory.worldId'],hash:createHash('sha256').update(JSON.stringify(Object.fromEntries(keys.map(k=>[k,j[k]])))).digest('hex')};
fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
