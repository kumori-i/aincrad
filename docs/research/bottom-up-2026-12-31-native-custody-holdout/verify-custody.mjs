import assert from 'node:assert/strict';
import fs from 'node:fs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function norm(j){const ids=j.final.map(n=>n.discovery.changeMemory.worldId);assert(ids.every(id=>typeof id==='string'&&/^[0-9a-f-]{36}$/.test(id)&&id===ids[0]));for(const n of j.final)delete n.discovery.changeMemory.worldId;return j;}
const audit=read('results.json'),out=[];
for(const row of audit.runs.filter(r=>r.kind==='fresh-shadow'&&r.offers.length)){
 const {dir,i}=row,old=norm(read('../native-holdout/shadow-'+i+'.json')),shadow=norm(read(dir+'-shadow-'+i+'.json')),withheld=norm(read(dir+'-withheld-'+i+'.json')),active=norm(read(dir+'-active-'+i+'.json'));
 assert.deepEqual(shadow,withheld,'exact controls');
 for(const k of Object.keys(old))if(k!=='gate')assert.deepEqual(k==='decisions'?shadow[k].map(({epoch,...r})=>r):shadow[k],old[k],'old shadow '+k);
 const g=active.gate,c=shadow.gate,e=row.offers[0];assert(g&&c);assert.deepEqual(g.entry,c.entry);assert.deepEqual(g.proposal,c.proposal);assert(g.actualMatch&&c.actualMatch);assert.equal(g.need,'understanding');assert.equal(c.need,'understanding');
 assert.equal(g.entry.t,e.t);assert.equal(g.entry.view.actor,e.actor);assert.equal(g.proposal.index,e.index);assert.equal(g.proposal.gap,e.gap);assert.deepEqual(g.proposal.evidence,e.evidence);assert.deepEqual(g.actual,e.choice.action);assert.deepEqual(c.actual,e.base.action);
 const T=g.entry.t,id=g.entry.view.actor,target=g.actual.targetId;
 for(const k of ['rows','menus','decisions','frames','accepted'])assert.deepEqual(active[k].filter(x=>x.t<T),shadow[k].filter(x=>x.t<T),'pre-choice '+k);
 assert.deepEqual(active.contacts.filter(x=>x.endTick<T),shadow.contacts.filter(x=>x.endTick<T),'pre-choice contacts');
 const contact=(j,a)=>j.contacts.find(x=>x.t===T&&x.actorId===id&&same(x.request,a));
 const ac=contact(active,g.actual),sc=contact(shadow,c.actual),x=classifyTypedOutcome(id,ac),y=classifyTypedOutcome(id,sc);
 const strict=x.ok&&x.effect==='custody-acquired'&&y.ok&&y.effect==='observed-nondetachment'&&sc.start.inventory.includes(target)===false&&sc.end.inventory.includes(target)===false;
 const later=shadow.contacts.filter(c=>c.t>T&&c.actorId===id&&c.request.targetId===target).map(c=>classifyTypedOutcome(id,c)).find(z=>z.ok&&z.effect==='custody-acquired')??null;
 const totals=j=>{const p=j.contacts.map(c=>classifyTypedOutcome(c.actorId,c)).filter(x=>x.ok),stats={};for(const x of p)stats[x.effect]=(stats[x.effect]??0)+1;return {effects:stats,paid:p.reduce((n,x)=>n+x.clock.paidSeconds,0),diagnostics:j.proofDiagnostics.length};};
 out.push({dir,i,t:T,actor:id,target,base:c.actual,choice:g.actual,gap:g.proposal.gap,proof:g.proposal.evidence,active:x,shadow:y,activeReceipt:ac?.completion.result??null,shadowReceipt:sc?.completion.result??null,strict,later,delay:strict&&later?later.clock.endedAt-x.clock.endedAt:null,totals:{active:totals(active),shadow:totals(shadow),withheld:totals(withheld)}});
}
const compact={ordinarySites:audit.runs.filter(r=>r.kind==='fresh-shadow').length,gateSites:out.length,strict:out.filter(x=>x.strict).length,results:out.map(x=>({dir:x.dir,i:x.i,t:x.t,actor:x.actor,target:x.target,base:x.base,choice:x.choice,gap:x.gap,proof:x.proof,active:x.active.ok?x.active.effect:x.active.reason,shadow:x.shadow.ok?x.shadow.effect:x.shadow.reason,activeReceipt:x.activeReceipt,shadowReceipt:x.shadowReceipt,delay:x.delay,totals:x.totals}))};
fs.writeFileSync('custody-results.json',JSON.stringify({compact,out},null,2)+'\n');console.log(JSON.stringify(compact,null,2));
