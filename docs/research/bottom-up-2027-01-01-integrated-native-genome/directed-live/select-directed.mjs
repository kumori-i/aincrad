import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),norm=z=>structuredClone(z).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n;});
const s=read('../native-seeded-habitat/fresh/seeded-admission-withheld-1.json'),w=read('fresh/seeded-directed-shadow-1.json'),offline=read('../native-directed-social/directed-social-seed0-seed1.json').results.seed1,inquiry=read('../native-directed-social/directed-inquiry-seed0-seed1-long.json').results.seed1;let checks=0;const hashes={};
a.deepEqual(Object.keys(w).filter(k=>!['directedFull','directedPrefix','directedChanges','directedOffers','directedActivated'].includes(k)).sort(),Object.keys(s).sort());checks++;
for(const f of Object.keys(s)){const x=f==='final'?norm(s[f]):s[f],y=f==='final'?norm(w[f]):w[f];a.deepEqual(y,x,f);hashes[f]=hash(x);checks++;}
a.equal(w.directedActivated,false);checks++;
for(const k of ['directedFull','directedPrefix','directedChanges']){a.equal(hash(w[k]),offline.hashes[k],k);checks++;}
const project=x=>Object.fromEntries(['t','actor','at','scope','body','proposal'].map(k=>[k,x[k]]));
a.deepEqual(w.directedOffers.map(project),inquiry.gates);checks++;
for(const p of w.directedOffers){a.equal(p.selected,0);a.deepEqual(p.actual,p.proposal.base.action);checks+=2;}
const selection=w.directedOffers.length?project(w.directedOffers[0]):null;
fs.writeFileSync('directed-selection.json',JSON.stringify(selection,null,2)+'\n');
const out={checks,exactFields:Object.keys(hashes).length,ordinaryHash:hash(hashes),full:w.directedFull.length,prefix:w.directedPrefix.length,changes:w.directedChanges.length,offers:w.directedOffers.length,selection};
fs.writeFileSync('directed-shadow-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,exactFields:out.exactFields,full:out.full,prefix:out.prefix,changes:out.changes,offers:out.offers,selection:selection?{t:selection.t,actor:selection.actor,source:selection.proposal.hypothesis.source,motor:selection.proposal.hypothesis.motor}:null},null,2));
