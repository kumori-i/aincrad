import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),norm=z=>structuredClone(z).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n;});
const ordinary=read('../native-repeated-source/fresh/repeated-admission-withheld-1.json'),w=read('fresh/repeated-composition-shadow-1.json'),s=read('composition-selection.json');
let checks=0;const hashes={};a.deepEqual(Object.keys(w).filter(k=>!['compositionOffers','compositionActivated'].includes(k)).sort(),Object.keys(ordinary).sort());checks++;
for(const f of Object.keys(ordinary)){const x=f==='final'?norm(ordinary[f]):ordinary[f],y=f==='final'?norm(w[f]):w[f];a.deepEqual(y,x,f);hashes[f]=hash(x);checks++;}
a.equal(w.compositionActivated,false);checks++;
const project=x=>Object.fromEntries(Object.entries(x).filter(([k])=>!['actual','need','selected','activated'].includes(k)));
a.deepEqual(w.compositionOffers.map(project),[s]);checks++;
for(const p of w.compositionOffers){a.equal(p.selected,0);a.deepEqual(p.actual,p.base);a.equal(p.need,'understanding');checks+=3;}
const out={checks,exactFields:Object.keys(hashes).length,ordinaryHash:hash(hashes),offers:w.compositionOffers.length,selection:s};fs.writeFileSync('shadow-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,exactFields:out.exactFields,offers:out.offers,selection:{t:s.t,actor:s.actor,choice:s.choice}},null,2));
