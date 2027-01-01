import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './fresh/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const s=read('../native-context-binding/fresh/fresh-unified-shadow-3.json'),j=read('fresh/fresh-unified-shadow-3.json'),b=read('fresh/lifetime-boundary-results.json');let checks=0;
a.equal(j.seconds,240);a.equal(j.proofDiagnostics.length,0);a.deepEqual(Object.keys(j).sort(),Object.keys(s).sort());checks+=3;
const hashes={};
for(const f of Object.keys(j).filter(k=>k!=='final')){a.deepEqual(j[f],s[f],f);checks++;hashes[f]=hash(j[f]);}
const normalize=z=>structuredClone(z).map(n=>{a(n.discovery.changeMemory.ownerId===n.id);n.discovery.changeMemory.worldId='fresh-world-identity';return n});
const old=normalize(s.final),current=normalize(j.final);a.deepEqual(current,old);checks++;hashes.final=hash(current);
const contacts=j.contacts.flatMap(c=>{const r=attest(c.actorId,c);return r?[{r,c}]:[]});
a.equal(contacts.length,b.accepted.length);checks++;
for(const [k,{r,c}] of contacts.entries()){
 const q=b.accepted[k];a.equal(q.t,c.endTick);a.equal(q.actor,r.actor);a.equal(q.session,r.session);a.equal(q.epoch,r.epoch);a.equal(q.scene,r.scene);a.equal(q.target,r.target);a.equal(q.cue,r.cue);a.equal(q.motor,r.motor);a.equal(q.effect,r.effect);a.equal(q.event,r.event);a.equal(q.at,r.at);checks+=11;
}
const outcomes=[];
for(const p of b.boundary){
 a.equal(p.initialScope.epoch,0);a.equal(p.initialScope.state,'awake');a.deepEqual(p.initialRecords,p.finalRecords);checks+=3;
 const own=b.accepted.filter(r=>r.actor===p.actor),expected=new Map();for(const r of own){const key=JSON.stringify([r.scene,r.target,r.cue,r.motor]);expected.delete(key);const {t,...record}=r;expected.set(key,record);}
 a.deepEqual(p.initialRecords,[...expected.values()].slice(-128));checks++;
 const stages=p.stages.map(x=>({kind:x.kind,epoch:x.scope.epoch,state:x.scope.state,time:x.event.at,eventId:x.event.id}));
 a.equal(stages[0].kind,'collapse');a.equal(stages[0].epoch,1);checks+=2;
 if(p.rescue.ok){a.deepEqual(stages.map(x=>[x.kind,x.epoch,x.state]),[['collapse',1,'collapsed'],['rescue',2,'recovering'],['recovery',3,'awake']]);a(p.oldReceiptRejected);a.equal(p.finalScope.life,p.initialScope.life);checks+=3;}
 for(const q of p.queries){a.equal(q.result.reason,'historical-own-evidence');a.equal(q.result.provenance,'historical-only');a(q.result.evidence.every(r=>r.actor===p.actor&&r.life===p.initialScope.life&&r.epoch===0&&r.target!==q.q.target&&r.cue===q.q.cue&&r.motor===q.q.motor));checks+=3;}
 outcomes.push({actor:p.actor,ownAccepted:own.length,retained:p.finalRecords.length,stages,rescue:p.rescue,oldReceiptRejected:p.oldReceiptRejected??false,queryCount:p.queries.length,firstQuery:p.queries[0]??null,historyHash:hash(p.finalRecords)});
}
const out={checks,fields:Object.keys(hashes).length,ordinaryHash:hash(hashes),accepted:b.accepted.length,outcomes,controlledBoundary:true,autonomousAfterBoundary:false};
fs.writeFileSync('boundary-audit-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,outcomes:out.outcomes.map(({firstQuery,...z})=>z)},null,2));
