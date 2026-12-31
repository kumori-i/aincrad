import a from 'node:assert/strict';
import fs from 'node:fs';
import {classifyNativeOutcome} from './native-counterevidence.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// World ID is a fresh random UUID in persisted discovery diagnostics only.
// Verify valid and shared within run, then remove that one nondeterministic field.
function norm(j){const ids=j.final.map(n=>n.discovery.changeMemory.worldId);a.ok(ids.every(id=>typeof id==='string'&&/^[0-9a-f-]{36}$/.test(id)&&id===ids[0]));for(const n of j.final)delete n.discovery.changeMemory.worldId;return j;}
const audit=read('results.json'),out=[];
for(const row of audit.runs){
 if(!row.regulationOffers.length)continue;
 const {dir,i}=row,old=norm(read('shadow-'+i+'.json')),shadow=norm(read(dir+'-shadow-'+i+'.json')),withheld=norm(read(dir+'-withheld-'+i+'.json')),active=norm(read(dir+'-active-'+i+'.json'));
 a.deepEqual(shadow,withheld,'matched controls exact');
 for(const k of Object.keys(old))if(k!=='gate'){
  if(k==='decisions')a.deepEqual(shadow[k].map(({epoch,...r})=>r),old[k],'shadow versus frozen '+k);
  else a.deepEqual(shadow[k],old[k],'shadow versus frozen '+k);
 }
 const g=active.gate,c=shadow.gate,expected=row.regulationOffers[0];
 a.ok(g&&c);a.deepEqual(g.entry,c.entry,'same menu prefix');a.deepEqual(g.proposal,c.proposal);a.ok(g.actualMatch&&c.actualMatch);a.equal(g.need,'understanding');a.equal(c.need,'understanding');
 a.equal(g.entry.t,expected.t);a.equal(g.entry.view.actor,expected.actor);a.equal(g.proposal.index,expected.index);a.equal(g.proposal.gap,expected.gap);a.deepEqual(g.proposal.evidence,expected.evidence);a.deepEqual(g.actual,expected.choice.action);a.deepEqual(c.actual,expected.base.action);
 const T=g.entry.t,id=g.entry.view.actor,target=g.actual.targetId;
 for(const k of ['rows','menus','decisions','frames','accepted'])a.deepEqual(active[k].filter(x=>x.t<T),shadow[k].filter(x=>x.t<T),'pre-choice '+k);
 a.deepEqual(active.contacts.filter(x=>x.endTick<T),shadow.contacts.filter(x=>x.endTick<T),'pre-choice contact');
 const contact=(j,action)=>j.contacts.find(x=>x.t===T&&x.actorId===id&&same(x.request,action));
 const ac=contact(active,g.actual),sc=contact(shadow,c.actual),x=classifyNativeOutcome(id,ac),y=classifyNativeOutcome(id,sc);
 a.ok(x.ok||x.reason);a.ok(y.ok||y.reason);
 const strict=x.ok&&x.kind==='change'&&y.ok&&y.kind==='unchanged';
 // Post-hoc descriptive custody receipt, separate from the frozen detachment endpoint.
 const secondary={activeCode:ac?.completion.result?.code??null,controlCode:sc?.completion.result?.code??null,activeInventoryBefore:ac?.start.inventory??null,activeInventoryAfter:ac?.end.inventory??null,controlInventoryBefore:sc?.start.inventory??null,controlInventoryAfter:sc?.end.inventory??null};
 const later=shadow.contacts.filter(c=>c.t>T&&c.actorId===id&&c.request.targetId===target).map(c=>classifyNativeOutcome(id,c)).find(z=>z.ok&&z.kind==='change')??null;
 const stats=j=>{const xs=j.contacts.map(c=>classifyNativeOutcome(c.actorId,c)).filter(x=>x.ok);return {changes:xs.filter(x=>x.kind==='change').length,unchanged:xs.filter(x=>x.kind==='unchanged').length,paidSeconds:xs.reduce((s,x)=>s+x.clock.paidSeconds,0),diagnostics:j.proofDiagnostics.length};};
 out.push({dir,i,t:T,actor:id,target,base:c.actual,choice:g.actual,value:g.proposal.value,proof:g.proposal.evidence.map(r=>({event:r.event,target:r.target,at:r.at})),gap:g.proposal.gap,active:x,shadow:y,strict,secondary,later,delay:strict&&later?later.clock.endedAt-x.clock.endedAt:null,totals:{active:stats(active),shadow:stats(shadow),withheld:stats(withheld)}});
}
const compact={audit:audit.compact.ordinary,panels:audit.runs.length,gateRuns:out.length,strict:out.filter(r=>r.strict).length,results:out.map(r=>({dir:r.dir,i:r.i,t:r.t,actor:r.actor,target:r.target,base:r.base,choice:r.choice,value:r.value,proof:r.proof,gap:r.gap,active:r.active.ok?r.active.kind:r.active.reason,shadow:r.shadow.ok?r.shadow.kind:r.shadow.reason,delay:r.delay,secondary:r.secondary,totals:r.totals}))};
fs.writeFileSync('causal-results.json',JSON.stringify({compact,out},null,2)+'\n');console.log(JSON.stringify(compact,null,2));
