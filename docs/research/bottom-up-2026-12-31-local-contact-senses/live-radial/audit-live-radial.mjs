import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const ref=read('native/unified-unified-shadow-0.json'),j=read('live-radial/unified-unified-shadow-0.json'),r=read('radial/radial-results.json'),p=read('prefix/prefix-results.json');let checks=0;
a.equal(j.seconds,240);a.deepEqual(j.site,ref.site);a.equal(j.proofDiagnostics.length,0);checks+=3;
const fields=['contacts','rows','accepted','menus','decisions','moves','proofDiagnostics','frames','menuBodies','hypotheses','stateHypotheses','proposals','forecasts','bodySamples','chainReceipts','chainQueries','chainEnded','intentionEvents','agencyOnsets','agencyEnded','agencyOffers','agencyStats','waterEndpoints','waterFeedback','chainStats','learnerStats'];const hashes={};
for(const f of fields){a.deepEqual(j[f],ref[f],f);hashes[f]=hash(j[f]);checks++;}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function norm(x){const n=structuredClone(x);for(const a0 of n){a(uuid.test(a0.discovery.changeMemory.worldId));a0.discovery.changeMemory.worldId='fresh-world-identity';checks++;}return n;}
a.deepEqual(norm(j.final),norm(ref.final));checks++;
const full=r.rows.map(x=>({actor:x.actor,peer:x.peer,scene:'valley',t:x.end,begin:x.begin,all:x.all,directed:x.directed})).sort((a,b)=>a.t-b.t||a.actor.localeCompare(b.actor));
const prefix=p.rows.flatMap(x=>x.observations.map(o=>({actor:x.actor,peer:x.peer,scene:'valley',t:o.t,begin:x.begin,observedFirst:x.observedFirst,all:o.all,directed:o.directed}))).sort((a,b)=>a.t-b.t||a.actor.localeCompare(b.actor));
const sorted=x=>[...x].sort((a,b)=>a.t-b.t||a.actor.localeCompare(b.actor));
a.deepEqual(sorted(j.radialFull),full);a.deepEqual(sorted(j.radialPrefix),prefix);checks+=2;
const last=j.radialPrefix.findLast(x=>x.actor==='aster'&&x.t<6259);a.equal(last.t,6255);a.equal(last.all.label,'grasp');a.equal(last.directed.label,'grasp');checks+=3;
const out={checks,behaviorHash:hash(hashes),fullQueries:j.radialFull.length,prefixQueries:j.radialPrefix.length,learned:j.radialLearned.length,stats:j.radialStats,lastBeforeChoice:last,recognitionHash:hash({full:sorted(j.radialFull),prefix:sorted(j.radialPrefix)})};
fs.writeFileSync('live-radial-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,stats:Object.fromEntries(Object.entries(out.stats).map(([a,v])=>[a,v.stats]))},null,2));
