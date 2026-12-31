import fs from 'node:fs';import assert from 'node:assert/strict';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {attest} from './native-prediction-port.mjs';
import {verifyMove} from './route-proof.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const norm=j=>{const ids=j.final.map(x=>x.discovery.changeMemory.worldId);assert(ids.every(x=>/^[a-f0-9-]{36}$/.test(x)&&x===ids[0]));for(const x of j.final)delete x.discovery.changeMemory.worldId;return j;};
const core=({gate,...j})=>j;
const audit=read('attention-compact.json'),row=audit.runs.find(r=>r.dir==='fresh'&&r.i===0);
assert.equal(audit.gateSites,1);
const expected=row.offers[0],active=norm(read('causal-active-0.json')),shadow=norm(read('causal-shadow-0.json')),withheld=norm(read('causal-withheld-0.json')),old=norm(read('../fresh/shadow-0.json'));
assert.deepEqual(core(shadow),core(withheld));
for(const k of Object.keys(old))if(k!=='gate')assert.deepEqual(k==='decisions'?shadow[k].map(({epoch,...r})=>r):shadow[k],old[k],k);
const g=active.gate,h=shadow.gate,w=withheld.gate;assert(g&&h&&w);
const {actual,need,selected,actualMatch,...g0}=g;
for(const z of [h,w]){const {actual,need,selected,actualMatch,...p}=z;assert.deepEqual(p,g0);assert(actualMatch);assert.equal(need,'understanding');}
assert(actualMatch);assert.equal(need,'understanding');
assert.equal(g.entry.t,expected.t);assert.equal(g.entry.view.actor,expected.actor);assert.deepEqual(g.proposal,Object.fromEntries(Object.entries(expected).filter(([k])=>!['t','actor'].includes(k))));
assert.deepEqual(g.actual,expected.choice.action);assert.deepEqual(h.actual,expected.base.action);
const T=g.entry.t,actor=g.entry.view.actor,target=g.proposal.choice.origin.objectId,cue=g.proposal.hypothesis.cue;
for(const k of ['rows','menus','decisions','frames','accepted'])assert.deepEqual(active[k].filter(x=>x.t<T),shadow[k].filter(x=>x.t<T),'prefix '+k);
assert.deepEqual(active.contacts.filter(x=>x.endTick<T),shadow.contacts.filter(x=>x.endTick<T));
assert(!active.contacts.some(c=>c.actorId===actor&&c.endTick<T&&attest(actor,c)?.effect==='custody-acquired'&&attest(actor,c)?.cue===cue));
assert(!active.decisions.some(d=>d.actor===actor&&d.t<T&&d.action?.targetId===target));
function assess(j,gate){
 const move=j.moves.find(m=>m.entry.t===T&&m.entry.view.actor===actor&&same(m.choice.action,gate.actual));
 const outcome=move&&verifyMove(move,80);
 const contacts=j.contacts.filter(c=>c.actorId===actor&&c.t>T&&c.request.targetId===target).map(c=>({t:c.t,endTick:c.endTick,motor:c.request.type,receipt:classifyTypedOutcome(actor,c),own:attest(actor,c)}));
 const counts={};for(const c of j.contacts){const p=classifyTypedOutcome(c.actorId,c);if(p.ok)counts[p.effect]=(counts[p.effect]??0)+1;}
 return {move:move?{endTick:move.endTick??null,origin:move.choice.origin,outcome,receipt:move.completion?.result??null}:null,contacts,counts,proofErrors:j.proofDiagnostics.length};
}
const A=assess(active,g),S=assess(shadow,h),W=assess(withheld,w);assert.deepEqual(S,W);
const result={sites:21,gates:1,actor,t:T,target,hypothesis:g.proposal.hypothesis,evidence:g.proposal.evidence,gap:g.proposal.gap,active:A,shadow:S,withheld:W};
fs.writeFileSync('attention-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
