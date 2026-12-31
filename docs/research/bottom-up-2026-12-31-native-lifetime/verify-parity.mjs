import fs from 'node:fs';import a from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync(p)),old=read('../fresh/shadow-0.json'),now=read('parity-shadow-0.json');
for(const j of [old,now]){const ids=j.final.map(x=>x.discovery.changeMemory.worldId);a(ids.every(x=>/^[a-f0-9-]{36}$/.test(x)&&x===ids[0]));for(const x of j.final)delete x.discovery.changeMemory.worldId;}
const fields=['site','seconds','contacts','rows','final','accepted','menus','moves','proofDiagnostics','frames','menuBodies'];
for(const k of fields)a.deepEqual(now[k],old[k],k);
a.deepEqual(now.decisions.map(({epoch,...d})=>d),old.decisions);
a.equal(now.proposals.every(p=>p.selected===0&&p.actualMatch),true);
console.log(JSON.stringify({physicalParity:true,fields:[...fields,'decisions'],optionalMenus:now.menus.length,shadowProposals:now.proposals.length,contacts:now.contacts.length,oldMotionHypotheses:old.hypotheses.length,newMotionHypotheses:now.hypotheses.length,learnerStats:now.learnerStats},null,2));
