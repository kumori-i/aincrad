import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),norm=z=>structuredClone(z).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n;});
const s=read('../native-seeded-habitat/fresh/seeded-admission-withheld-1.json'),w=read('fresh/seeded-ambient-shadow-1.json'),offline=read('ambient-change-seed0-seed1.json').results.seed1;let checks=0;const hashes={};
a.deepEqual(Object.keys(w).filter(k=>!['ambientRecords','ambientOffers','ambientActivated'].includes(k)).sort(),Object.keys(s).sort());checks++;
for(const f of Object.keys(s)){const x=f==='final'?norm(s[f]):s[f],y=f==='final'?norm(w[f]):w[f];a.deepEqual(y,x,f);hashes[f]=hash(x);checks++;}
a.equal(w.ambientActivated,false);a.deepEqual(w.ambientRecords,offline.observations);checks+=2;
const project=x=>Object.fromEntries(['t','actor','at','scope','proposal'].map(k=>[k,x[k]]));
a.deepEqual(w.ambientOffers.map(project),offline.gates);checks++;
for(const p of w.ambientOffers){a.equal(p.selected,0);a.deepEqual(p.actual,p.proposal.base.action);checks+=2;}
const qualifying=w.ambientOffers.filter(x=>x.proposal.base.action.targetId&&x.proposal.choice.action.targetId&&x.proposal.base.action.targetId!==x.proposal.choice.action.targetId&&['grasp','pull','strike','inspect_object','catch'].includes(x.proposal.base.action.type)&&['grasp','pull','strike','inspect_object','catch'].includes(x.proposal.choice.action.type)&&JSON.stringify(x.proposal.base.action)!==JSON.stringify(x.proposal.choice.action));
const selection=qualifying[0]?project(qualifying[0]):null;
fs.writeFileSync('ambient-selection.json',JSON.stringify(selection,null,2)+'\n');
const out={checks,exactFields:Object.keys(hashes).length,ordinaryHash:hash(hashes),records:w.ambientRecords.length,offers:w.ambientOffers.length,qualifying:qualifying.map(x=>({t:x.t,actor:x.actor,source:x.proposal.prior[0].source})),selection};
fs.writeFileSync('ambient-shadow-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,exactFields:out.exactFields,records:out.records,offers:out.offers,qualifying:out.qualifying,selection:selection?{t:selection.t,actor:selection.actor,source:selection.proposal.prior[0].source}:null},null,2));
