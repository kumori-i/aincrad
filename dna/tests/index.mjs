import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('../capabilities.json',import.meta.url)));
const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url)));
assert.equal(data.dnaVersion,pkg.version);assert.equal(data.schema,1);
const seen=new Set(),statuses=new Set(['authored-native','native-scaffold','portable-research-verified','research-verified','research-diagnostic','research-null','not-demonstrated']);
for(const c of data.capabilities){
 assert.match(c.id,/^[a-z0-9-]+$/);assert(!seen.has(c.id));seen.add(c.id);
 assert(statuses.has(c.status));assert(c.finding&&c.limit&&c.name);assert(c.evidence.length>0);
 if(c.status==='portable-research-verified')assert(c.implementation.some(p=>p.startsWith('dna/')));
 for(const p of [...c.implementation,...c.evidence]){assert(!p.includes('..'));assert(existsSync(new URL('../../'+p,import.meta.url)),p);}
}
console.log(seen.size+' capability records validated');
