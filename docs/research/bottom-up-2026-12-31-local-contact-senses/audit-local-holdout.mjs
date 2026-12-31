import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const s=read('../native-agency-fresh/shadow/unified-unified-shadow-1.json'),j=read('holdout/unified-unified-shadow-1.json'),cut=64800;let checks=0;
a.equal(j.seconds,1080);a.equal(s.seconds,1080);checks++;a.deepEqual(s.site,j.site);a.equal(j.proofDiagnostics.length,0);checks+=3;
const filter=x=>true,fields=['decisions','rows','menus','forecasts','chainReceipts','agencyOnsets','contacts','bodySamples','hypotheses','stateHypotheses','proposals','accepted','waterFeedback','intentionEvents','moves','waterEndpoints','chainEnded','agencyEnded','agencyOffers','agencyStats','chainStats','learnerStats'];
const hashes={};for(const f of fields){a.deepEqual(j[f],s[f],f);hashes[f]=hash(j[f]);checks++;}
const strip=({ownLocalContact,peerLocalContact,...f})=>f;
a.deepEqual(j.frames.filter(filter).map(strip),s.frames.filter(filter),'directed frames');checks++;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function norm(x){const q=structuredClone(x),ids=[];for(const n of q){a(n.discovery.changeMemory.ownerId===n.id&&uuid.test(n.discovery.changeMemory.worldId));ids.push(n.discovery.changeMemory.worldId);n.discovery.changeMemory.worldId='fresh-world-identity';checks++;}a.equal(new Set(ids).size,1);checks++;return q;}
a.deepEqual(norm(j.final),norm(s.final));checks++;
const counts={},proofs=[],sets={own:new Set(),peer:new Set()};
for(const f of j.frames){
 for(const c of ['own','peer']){
  const q=f[c+'LocalContact'];a(q&&['radius','unknown'].includes(q.visibility));checks++;
  if(q.visibility==='unknown'){a.deepEqual(Object.keys(q),['visibility']);continue;}
  a.deepEqual(Object.keys(q).sort(),['value','visibility']);a(Number.isFinite(q.value)&&q.value>=4&&q.value<=24);a.equal(f[c+'Motor'].visibility,'unknown');checks+=3;
  const actor=c==='own'?f.actor:f.peer?.id;
  a(actor&&f.awake);checks++;
  const cs=j.contacts.filter(x=>x.actorId===actor&&x.t<f.t&&x.endTick>f.t&&x.start.scene===f.scene&&x.dispatch.admitted&&!x.dispatch.threw&&x.completion.result.durationSeconds>0&&x.liveEvent?.details?.result?.handling?.activeActionSeconds===x.completion.result.durationSeconds&&x.liveExperiment?.actionId===x.completion.eventId);
  inc(counts,c+':radius');
  if(cs.length!==1){inc(counts,c+':no-exact-completed-contact');proofs.push({channel:c,t:f.t,observer:f.actor,actor,reason:'absent-or-ambiguous',candidates:cs.length});continue;}
  const r=cs[0],o=r.start.objects.find(o=>o.id===r.request.targetId);if(!o||dist(r.start.position,o.position)>1e-6){inc(counts,c+':not-coincident-at-start');proofs.push({channel:c,t:f.t,actor,reason:'start-unverified',event:r.completion.eventId});continue;}
  inc(counts,c+':validated');sets[c].add(actor+':'+r.completion.eventId);checks++;
 }
}
const report={checks,counts,distinct:{own:sets.own.size,peer:sets.peer.size},unqualified:proofs,behaviorHash:hash(hashes),localHash:hash(j.frames.map(f=>[f.t,f.actor,f.ownLocalContact,f.peerLocalContact]))};
fs.writeFileSync('native-local-holdout-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
