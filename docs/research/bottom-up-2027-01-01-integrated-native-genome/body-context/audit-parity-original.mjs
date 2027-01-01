import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const [j,old]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p)));
const skip=new Set(['bodyContextSamples','contextForecasts','contextReceipts','contextSurprises','interoceptiveBoundaries']);
const keys=Object.keys(old).filter(k=>!skip.has(k));a.deepEqual(Object.keys(j).filter(k=>!skip.has(k)).sort(),[...keys].sort());
for(const k of keys)a.deepEqual(j[k],old[k],k);
const result={fields:keys.length,exact:keys,hash:createHash('sha256').update(JSON.stringify(Object.fromEntries(keys.map(k=>[k,j[k]])))).digest('hex')};
fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
