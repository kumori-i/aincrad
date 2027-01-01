import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const input=process.argv[2];if(!input)throw Error('Pass the newly reconstructed site-1 ordinary trajectory JSON.');
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),j=read(input),s=read(new URL('./mixed-ecology/adaptive-sense-results.json',import.meta.url)).sites[1],hashes={};
for(const f of Object.keys(j).filter(k=>k!=='final'))hashes[f]=hash(j[f]);
hashes.final=hash(structuredClone(j.final).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n}));
const result={fields:Object.keys(hashes).length,actualHash:hash(hashes),expectedHash:s.behaviorHash};
a.equal(result.fields,s.fields);a.equal(result.actualHash,result.expectedHash);
console.log(JSON.stringify(result,null,2));
