import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const [old,j]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p))),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),fields=['site','seconds','decisions','frames','bodySamples','chainReceipts'],digests={};
for(const f of fields){a.deepEqual(j[f],old[f],f);digests[f]=hash(j[f]);}
const result={fields,checks:fields.length,digests,limit:'Receipt and retained experiment metadata may differ; exact behavior, own/peer visible frames and body samples only.'};
fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
