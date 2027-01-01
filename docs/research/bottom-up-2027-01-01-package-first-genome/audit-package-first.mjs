import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const ref=read('../native-integrated-genome/native/unified-unified-shadow-0.json'),j=read('native/unified-unified-shadow-0.json');let checks=0;
a.deepEqual(Object.keys(j).sort(),Object.keys(ref).sort());a.equal(j.seconds,240);a.equal(j.proofDiagnostics.length,0);checks+=3;
const hashes={};for(const f of Object.keys(j).filter(k=>k!=='final')){a.deepEqual(j[f],ref[f],f);hashes[f]=hash(j[f]);checks++;}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function norm(x){const q=structuredClone(x),ids=[];for(const n of q){a(n.discovery.changeMemory.ownerId===n.id&&uuid.test(n.discovery.changeMemory.worldId));ids.push(n.discovery.changeMemory.worldId);n.discovery.changeMemory.worldId='fresh-world-identity';checks++;}a.equal(new Set(ids).size,1);checks++;return q;}
const one=norm(j.final),two=norm(ref.final);a.deepEqual(one,two);checks++;hashes.final=hash(one);
const out={checks,fields:Object.keys(hashes).length,behaviorHash:hash(hashes),appraisalEvents:j.appraisalEvents.length,radialLearned:j.radialLearned.length,socialObserved:j.socialObserved.length,archiveForecasts:j.archiveForecasts.length};
fs.writeFileSync('package-first-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
