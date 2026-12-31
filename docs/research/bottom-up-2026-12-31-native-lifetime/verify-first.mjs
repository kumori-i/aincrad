import fs from 'node:fs';import a from 'node:assert/strict';import {classifyTypedOutcome} from './typed-outcome.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),j=read('lifetime-results.json'),results=[];
for(const {i,firstDivergence:d,peerDivergence} of j.summary){
 const active=read('long-active-'+i+'.json'),shadow=read('long-shadow-'+i+'.json'),withheld=read('long-peer-withheld-'+i+'.json');
 a(d&&!peerDivergence);
 for(const x of [active,withheld]){const id=x.final[0].discovery.changeMemory.worldId;a(x.final.every(o=>o.discovery.changeMemory.worldId===id));for(const o of x.final)delete o.discovery.changeMemory.worldId;}
 for(const k of ['site','seconds','contacts','rows','final','accepted','menus','moves','proofDiagnostics','frames','menuBodies','decisions','forecasts','stateHypotheses','hypotheses','bodySamples','learnerStats'])a.deepEqual(active[k],withheld[k],k);
 const outcome=x=>{const c=x.contacts.find(c=>c.t===d.t&&c.actorId===d.a.actor);a(c);const r=classifyTypedOutcome(c.actorId,c);return {t:c.t,endTick:c.endTick,action:c.request,certified:r.ok,effect:r.ok?r.effect:r.reason,result:c.completion.result};};
 results.push({i,actor:d.a.actor,t:d.t,peerPhysicalFullParity:true,active:outcome(active),shadow:outcome(shadow),withheld:outcome(withheld)});
}
fs.writeFileSync('first-results.json',JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));
