import assert from 'node:assert/strict';import fs from 'node:fs';import {createLifetimeLearner} from './lifetime-learner.mjs';
const read=p=>JSON.parse(fs.readFileSync(p));let checks=0;
const check=f=>{f();checks++};
for(const [site,t,actor] of [[0,2637,'mira'],[5,8692,'aster']]){
 const j=read('../native-holdout/shadow-'+site+'.json'),i=j.menus.findIndex(m=>m.t===t&&m.view.actor===actor),entry={...j.menus[i],body:j.menuBodies[i].body,lifecycle:j.menuBodies[i].lifecycle},own=j.contacts.filter(c=>c.actorId===actor),L=createLifetimeLearner(actor,own[0].completion.token.session,0);
 for(const c of own.filter(c=>c.endTick<t))L.receive(c);
 for(const d of j.decisions.filter(d=>d.actor===actor&&d.t<t))L.noteDecision({...d,epoch:0});
 const z=L.propose(entry); check(()=>assert.equal(z.mechanism,'custody-reuse'));check(()=>assert.equal(z.choice.action.type,'grasp'));check(()=>assert.notEqual(z.proposal.evidence.target,z.choice.action.targetId));
 // Change native ordering to preserve personally earned choice. No override.
 const tr=structuredClone(entry.trace);[tr.choices[0],tr.choices[z.index]]=[tr.choices[z.index],tr.choices[0]];tr.choices[0].score+=2;
 check(()=>assert.equal(L.propose({...entry,trace:tr}).reason,'preserve-known-success'));
 check(()=>assert.deepEqual(L.propose(entry),z));
}
console.log(checks+' own-knowledge coordination guards passed');
