import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const entry=new URL('../experimental.mjs',import.meta.url).href;
const dir=mkdtempSync(join(tmpdir(),'aincrad-dna-parity-'));
try {
 for(const suffix of ['travel-continuation','travel-holdout']){
  const path=fileURLToPath(new URL('../../docs/research/bottom-up-2026-12-30-'+suffix+'/',import.meta.url));
  assert.deepEqual(readFileSync(new URL('../adapters/relational-travel-proof.mjs',import.meta.url)),readFileSync(join(path,'travel-proof.mjs')));
  assert.deepEqual(readFileSync(new URL('../adapters/relation-evidence.mjs',import.meta.url)),readFileSync(join(path,'relation-evidence.mjs')));
  for(const f of ['run.mjs','guards.mjs','choice-guards.mjs','expected-first.json','expected.sha256','context-novelty.mjs','relation-evidence.mjs','relation-learner.mjs','selective-curiosity.mjs','travel-proof.mjs','travel-world.mjs'])cpSync(join(path,f),join(dir,f));
  // Only substitute the extracted interfaces; frozen runner and fixture bytes untouched.
  writeFileSync(join(dir,'chain-memory.mjs'),`export {createRelationalDependencyLearner as createChainMemory} from ${JSON.stringify(entry)};\n`);
  writeFileSync(join(dir,'choice.mjs'),`import {continuationGate as gate} from ${JSON.stringify(entry)};\nexport const continuationGate=args=>gate({...args,isTravel:a=>a.type==='move'});\n`);
  for(const args of [['guards.mjs'],['choice-guards.mjs'],['run.mjs','results-final.json']]){
   const p=spawnSync(process.execPath,args,{cwd:dir,stdio:'inherit'});assert.equal(p.status,0);
  }
  const sha=createHash('sha256').update(readFileSync(join(dir,'results-final.json'))).digest('hex');
  assert.equal(sha,readFileSync(join(dir,'expected.sha256'),'utf8').split(/\s+/)[0]);
  console.log(suffix+' exact raw result parity: '+sha);
 }
}finally{rmSync(dir,{recursive:true,force:true});}
