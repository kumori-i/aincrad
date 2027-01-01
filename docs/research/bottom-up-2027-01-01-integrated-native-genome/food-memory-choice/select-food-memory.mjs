import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const ordinary=read('../native-seeded-habitat/fresh/seeded-admission-withheld-0.json'),shadow=read('fresh/seeded-food-memory-shadow-0.json');
const norm=z=>structuredClone(z).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n;});
let checks=0;const hashes={};
a.deepEqual(Object.keys(shadow).filter(k=>!['foodProbes','withheldCalls'].includes(k)).sort(),Object.keys(ordinary).sort());checks++;
for(const f of Object.keys(ordinary)){const u=f==='final'?norm(ordinary[f]):ordinary[f],v=f==='final'?norm(shadow[f]):shadow[f];a.deepEqual(v,u,f);checks++;hashes[f]=hash(u);}
a.equal(shadow.withheldCalls,0);checks++;
const eligible=[];
for(const p of shadow.foodProbes){
 a.deepEqual(p.returnedIds,p.candidates.map(t=>t.id));checks++;
 if(p.runBefore!=null||p.decision?.need!=='food'||!p.runAfter?.techniqueId||!p.candidates.some(c=>c.id===p.runAfter.techniqueId))continue;
 const technique=p.candidates.find(c=>c.id===p.runAfter.techniqueId);
 const support=ordinary.chainReceipts.map(x=>x.record).filter(r=>r.actor===p.actor&&r.epoch===p.epoch&&r.session===p.session&&r.sourceTarget===technique.sourceId&&r.sourceCue==='["still furry body","brown and dark red","fur and exposed soft tissue"]'&&r.outputCue==='["irregular","dark red","soft and fibrous"]'&&r.effect==='sustained'&&r.hunger==='easing'&&r.energy==='easing'&&r.recognizedAt<p.at);
 if(!support.length)continue;
 eligible.push({t:p.t,actor:p.actor,epoch:p.epoch,kind:p.kind,techniqueId:technique.id,sourceTarget:technique.sourceId,probe:p,support});
}
const selection=eligible[0]??null;
fs.writeFileSync('food-selection.json',JSON.stringify(selection,null,2)+'\n');
const out={checks,exactFields:Object.keys(hashes).length,ordinaryHash:hash(hashes),probes:shadow.foodProbes.length,eligible:eligible.map(p=>({t:p.t,actor:p.actor,kind:p.kind,techniqueId:p.techniqueId,action:p.probe.decision.action})),selection};
fs.writeFileSync('food-shadow-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,exactFields:out.exactFields,probes:out.probes,eligible:out.eligible,selection:selection?{actor:selection.actor,t:selection.t,kind:selection.kind,action:selection.probe.decision.action,techniqueId:selection.techniqueId,support:selection.support.length}:null},null,2));
