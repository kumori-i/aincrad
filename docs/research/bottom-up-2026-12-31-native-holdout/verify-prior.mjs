import assert from 'node:assert/strict';
import fs from 'node:fs';
import {join} from 'node:path';
const repo=process.argv[2];if(!repo)throw Error('repo path required');
const prior=JSON.parse(fs.readFileSync('prior-starts.json')),actual=[];
for(const p of prior.sourcePanels){
 assert(p.startsWith('docs/research/')&&!p.includes('..'));
 const rows=JSON.parse(fs.readFileSync(join(repo,p)));
 for(const r of rows)if(r.mira&&r.aster)for(const k of ['mira','aster']){
  const a=r[k];assert(Number.isFinite(a.x)&&Number.isFinite(a.y));
  if(!actual.some(b=>a.x===b.x&&a.y===b.y))actual.push(a);
 }
}
assert.deepEqual(actual,prior.coordinates);
console.log(actual.length+' distinct published prior starts verified');
