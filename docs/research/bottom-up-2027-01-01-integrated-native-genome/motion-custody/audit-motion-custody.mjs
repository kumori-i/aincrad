import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {classifyTypedOutcome} from './fresh/typed-outcome.mjs';import {attestMotionCustody} from './fresh/native-motion-custody.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1,key=x=>JSON.stringify(x);
const out={checks:0,arms:[]},selected={actor:'mira',target:'object:728',t:16830};
for(const mode of ['history-active','history-withheld']){
 const path='fresh/fresh-'+mode+'-3.json';if(!fs.existsSync(path)){out.arms.push({mode,status:'pending'});continue;}
 const j=read(path),original=read('../native-lifetime-continuation/'+path);a.deepEqual(Object.keys(j).filter(k=>k!=='motionReceipts').sort(),Object.keys(original).sort());out.checks++;
 const hashes={};
 for(const f of Object.keys(original).filter(k=>k!=='final')){a.deepEqual(j[f],original[f],f);hashes[f]=hash(j[f]);out.checks++;}
 const norm=z=>structuredClone(z).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n;});
 a.deepEqual(norm(j.final),norm(original.final));out.checks++;hashes.final=hash(norm(j.final));
 const counts={},contacts=new Map(j.contacts.map(c=>[key(c.completion.token),c])),examples=[];
 for(const r of j.motionReceipts){
  const c=contacts.get(key(r.token));a(c);a.equal(c.request.type,'grasp');a.deepEqual(attestMotionCustody(r.actor,c,r.samples),r.proof);out.checks+=3;
  const old=classifyTypedOutcome(r.actor,c);inc(counts,'old:'+(old.ok?old.effect:old.reason));inc(counts,'new:'+(r.proof.ok?r.proof.effect:r.proof.reason));
  if(r.proof.ok&&!old.ok)inc(counts,'new-qualified-old-unknown');
  if(r.proof.ok&&r.proof.displacement>0)inc(counts,'qualified-with-body-motion');
  if(r.actor===selected.actor&&c.request.targetId===selected.target&&c.t>=selected.t&&c.completion.result.code==='object_held'&&!examples.length)examples.push({t:c.t,endTick:c.endTick,old:old.ok?old.effect:old.reason,proof:r.proof,sampleCount:r.samples.length});
 }
 out.arms.push({mode,status:'observed',fields:Object.keys(hashes).length,behaviorHash:hash(hashes),counts,examples});
}
if(out.arms.every(x=>x.status==='observed')){
 const a0=out.arms[0].examples[0],b=out.arms[1].examples[0];out.selectedComparison={bothQualified:!!a0?.proof.ok&&!!b?.proof.ok,observedDifferenceSeconds:a0&&b?(b.endTick-a0.endTick)/60:null};
}
fs.writeFileSync('motion-custody-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,arms:out.arms.map(a=>({...a,examples:a.examples?.map(e=>({t:e.t,end:e.endTick,old:e.old,proof:e.proof.ok?e.proof.effect:e.proof.reason,displacement:e.proof.displacement,reach:e.proof.reach,sampleCount:e.sampleCount}))}))},null,2));
