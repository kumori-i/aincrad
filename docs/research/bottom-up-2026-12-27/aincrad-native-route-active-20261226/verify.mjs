import a from 'node:assert/strict';import fs from 'node:fs';
import {routeRank} from './route-rank.mjs';
import {verifyMove,same} from './route-proof.mjs';
import {validateNativeEvidence} from './native-evidence.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const r=p=>JSON.parse(fs.readFileSync(p)),norm=o=>JSON.parse(JSON.stringify(o,(k,v)=>k==='worldId'?'<world>':v));
let checks=0;const test=(s,f)=>{f();checks++;console.log('PASS',s)},reach=DISCOVERY_RULES.reach;
const out=[];
function firstTarget(j,g){const actor=g.entry.view.actor,id=g.proposal.choice.origin.objectId,at=g.entry.at;
 const contact=j.contacts.find(c=>c.actorId===actor&&c.request.targetId===id&&c.start.elapsed>=at);
 const change=j.contacts.find(c=>c.actorId===actor&&c.request.targetId===id&&c.start.elapsed>=at&&validateNativeEvidence(actor,c).ok);
 const short=c=>c?{start:c.start.elapsed,end:c.end.elapsed,type:c.request.type,code:c.completion.result.code,event:c.completion.eventId,verified:validateNativeEvidence(actor,c).ok}:null;
 return {contact:short(contact),change:short(change)};
}
for(const i of r('panel.json').keys()){
 const s=r('shadow-'+i+'.json'),b=r('active-'+i+'.json'),old=r('../aincrad-native-route-shadow-20261226/route-'+i+'.json');
 test('site '+i+' shadow exact prior native state and receipts',()=>{for(const k of ['rows','contacts','final','site','seconds','accepted','decisions'])a.deepEqual(norm(s[k]),norm(old[k]));});
 test('site '+i+' evidence diagnostics clean and paid route receipts valid',()=>{for(const j of [s,b]){a.deepEqual(j.proofDiagnostics,[]);for(const m of j.moves.filter(m=>m.completion)){a.deepEqual(m.outcome,verifyMove(m,reach));a.notEqual(m.outcome.reason,'invalid-receipt');}}});
 const g=b.gate,h=s.gate;
 if(!g||!h){test('site '+i+' no gate identical trajectories',()=>{a.equal(g,h);for(const k of ['rows','contacts','final','accepted','decisions','menus','moves'])a.deepEqual(norm(s[k]),norm(b[k]));});out.push({i,status:'no gate'});continue;}
 test('site '+i+' exact first causal gate and pre-gate trajectory',()=>{a.deepEqual(norm(g.entry),norm(h.entry));a.deepEqual(g.proposal,h.proposal);a.deepEqual(g.proposal,routeRank(g.entry,reach));
  a.deepEqual(norm(b.rows.filter(x=>x.t<g.entry.t)),norm(s.rows.filter(x=>x.t<g.entry.t)));a.deepEqual(norm(b.contacts.filter(x=>x.endTick<g.entry.t)),norm(s.contacts.filter(x=>x.endTick<g.entry.t)));
  a.equal(g.need,'understanding');a.equal(h.need,'understanding');a.equal(g.selected,g.proposal.index);a.equal(h.selected,0);
 });
 if(!g.actualMatch||!h.actualMatch){out.push({i,status:'recovery veto',gate:g});continue;}
 const actor=g.entry.view.actor,source=g.proposal.choice.origin.objectId,at=g.entry.at;
 test('site '+i+' actor-owned actual earlier paid association',()=>{const e=g.proposal.evidence,c=b.contacts.find(c=>c.actorId===actor&&c.completion.eventId===e.event);a.ok(c&&validateNativeEvidence(actor,c).ok);a.notEqual(e.target,source);a.ok(e.at<at);a.equal(g.entry.tried.includes(source),false);a.ok(g.proposal.gap>0&&g.proposal.gap<1.5);});
 const find=(j,gate)=>j.moves.find(m=>m.entry.t===gate.entry.t&&m.entry.view.actor===actor&&same(m.choice.action,gate.actual));
 const am=find(b,g),sm=find(s,h);
 test('site '+i+' actual native move choice and exact dispatch',()=>{a.ok(am&&sm);a.deepEqual(am.choice,g.proposal.choice);a.deepEqual(sm.choice,h.proposal.base);a.equal(am.dispatch.admitted,true);a.equal(sm.dispatch.admitted,true);});
 const active=firstTarget(b,g),withheld=firstTarget(s,h);
 out.push({i,status:'changed choice',actor,at,source,base:h.proposal.base.origin.objectId,gap:g.proposal.gap,activeMove:am.outcome,shadowMove:sm.outcome,active,withheld,delta:active.change&&withheld.change?withheld.change.end-active.change.end:null,controlCensored:!withheld.change});
}
console.log(JSON.stringify({checks,cases:out},null,2));fs.writeFileSync('summary.json',JSON.stringify({checks,cases:out},null,2)+'\n');
