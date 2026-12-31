import fs from 'node:fs';import a from 'node:assert/strict';import {createLifetimeLearner} from './lifetime-learner.mjs';
const j=JSON.parse(fs.readFileSync('../native-holdout/shadow-0.json')),t=5567,actor='mira',i=j.menus.findIndex(m=>m.t===t&&m.view.actor===actor),entry={...j.menus[i],body:j.menuBodies[i].body,lifecycle:j.menuBodies[i].lifecycle},own=j.contacts.filter(c=>c.actorId===actor),L=createLifetimeLearner(actor,own[0].completion.token.session,0);
for(const c of own.filter(c=>c.endTick<t))L.receive(c);
for(const d of j.decisions.filter(d=>d.actor===actor&&d.t<t))L.noteDecision({...d,epoch:0});
const z=L.propose(entry);a.equal(z.mechanism,'custody-reuse');a.equal(z.choice.action.type,'grasp');
const p=z.coeligible.find(x=>x.mechanism==='persistence');a(p);a(p.gap<z.gap);a.equal(entry.trace.choices[p.index].action.type,'strike');a.notEqual(p.index,z.index);
console.log('6 conflict arbitration guards passed');
