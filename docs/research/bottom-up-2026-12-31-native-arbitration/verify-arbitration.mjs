import assert from 'node:assert/strict';
import fs from 'node:fs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {arbitrate} from './arbitrate.mjs';
const read=p=>JSON.parse(fs.readFileSync(p));
const norm=j=>{const ids=j.final.map(n=>n.discovery.changeMemory.worldId);assert(ids.every(x=>/^[a-f0-9-]{36}$/.test(x)&&x===ids[0]));for(const n of j.final)delete n.discovery.changeMemory.worldId;return j;};
const arms=Object.fromEntries(['active','pressure','withheld','shadow'].map(m=>[m,norm(read('conflict-'+m+'-0.json'))]));
const ref=norm(read('../native-holdout/holdout-active-0.json')),native=norm(read('../native-holdout/shadow-0.json'));
const core=({gate,...j})=>j;
assert.deepEqual(core(arms.pressure),core(ref),'pressure-only exact prior replay');
assert.deepEqual(core(arms.withheld),core(arms.pressure),'withheld evidence gives pressure only');
const un=core(arms.shadow);un.decisions=un.decisions.map(({epoch,...x})=>x);
assert.deepEqual(un,core(native),'native shadow exact');
const g=arms.active.gate, t=g.entry.t, actor=g.entry.view.actor, target=g.actual.targetId;
const expected=read('../native-holdout/overlap.json');
assert.equal(expected.length,1);assert.equal(expected[0].tick,t);assert.equal(expected[0].actor,actor);assert.deepEqual(expected[0].custodyChoice,g.actual);
const prefix=({actual,need,selected,actualMatch,...p})=>p;
for(const [m,j] of Object.entries(arms)){
 assert.deepEqual(prefix(j.gate),prefix(g));assert(j.gate.actualMatch);assert.equal(j.gate.need,'understanding');
 assert.deepEqual(j.gate.actual,m==='active'?g.proposal.experience.choice.action:m==='shadow'?g.proposal.pressure.base.action:g.proposal.pressure.choice.action);
 for(const k of ['rows','menus','decisions','frames','accepted'])assert.deepEqual(j[k].filter(x=>x.t<t),arms.shadow[k].filter(x=>x.t<t),m+' '+k);
 assert.deepEqual(j.contacts.filter(x=>x.endTick<t),arms.shadow.contacts.filter(x=>x.endTick<t));
}
const prior=arms.shadow.decisions.filter(x=>x.t<t),{entry,old,typed,scope}=g;
const run=(e=entry,p=old,c=typed,h=prior,s=scope)=>arbitrate(e,p,c,h,s);
assert.deepEqual(run(),g.proposal);
const mutate=(o,f)=>{const n=structuredClone(o);f(n);return n;};
const guards=[
 ()=>run(entry,[],typed),()=>run(entry,old,[]),()=>run(entry,old,typed,prior,null),
 ()=>run(entry,old,typed,prior,{...scope,epoch:scope.epoch+1}),
 ()=>run(entry,old,typed.map(x=>({...x,actor:'wrong'}))),
 ()=>run(entry,old,typed.map(x=>({...x,session:'wrong'}))),
 ()=>run(entry,old,typed.map(x=>({...x,scene:'wrong'}))),
 ()=>run(entry,old,typed.map(x=>({...x,epoch:x.epoch+1}))),
 ()=>run(entry,old,typed.map(x=>({...x,at:entry.at}))),
 ()=>run(entry,old,typed.map(x=>({...x,paidSeconds:0}))),
 ()=>run(entry,old,typed.map(x=>({...x,cue:'wrong'}))),
 ()=>run(entry,old,typed.map(x=>({...x,target}))),
 ()=>run(entry,old,typed.map(x=>({...x,kind:'unchanged'}))),
 ()=>run(entry,old.map(x=>({...x,session:'wrong'})),typed),
 ()=>run(mutate(entry,x=>x.trace.sequence=0)),
 ()=>run(mutate(entry,x=>x.trace.freeHand=0)),
 ()=>run(mutate(entry,x=>x.lifecycle='SLEEPING')),
 ()=>run(mutate(entry,x=>x.view.objects=[])),
 ()=>run(mutate(entry,x=>x.view.inventory.push(target))),
 ()=>run(mutate(entry,x=>x.trace.choices[g.proposal.experience.index].score=NaN)),
 ()=>run(mutate(entry,x=>x.trace.choices[g.proposal.experience.index].action.targetId='object:999999')),
 ()=>run(entry,old,typed,[...prior,{t:t-1,actor,epoch:entry.view.epoch,action:g.actual}]),
 ()=>run(mutate(entry,x=>x.trace.choices[g.proposal.experience.index].score=x.trace.choices[g.proposal.pressure.index].score+.001))
];
for(const [i,f] of guards.entries())assert.notEqual(f().reason,'eligible','guard '+i);
const result={sitesAudited:6,coeligibleDisagreementSites:1,t,actor,target,guardCount:guards.length,evidence:g.proposal.experience.evidence,arms:{}};
for(const [m,j] of Object.entries(arms)){
 const c=j.contacts.find(x=>x.t===t&&x.actorId===actor&&JSON.stringify(x.request)===JSON.stringify(j.gate.actual));
 const x=classifyTypedOutcome(actor,c);
 const later=j.contacts.filter(x=>x.t>t&&x.actorId===actor&&x.request.targetId===target).map(x=>classifyTypedOutcome(actor,x)).find(x=>x.ok&&x.effect==='custody-acquired')??null;
 const effects={};for(const c of j.contacts){const x=classifyTypedOutcome(c.actorId,c);if(x.ok)effects[x.effect]=(effects[x.effect]??0)+1;}
 result.arms[m]={action:j.gate.actual,effect:x.ok?x.effect:x.reason,receipt:c?.completion?.result??null,endedAt:x.ok?x.clock.endedAt:null,paid:x.ok?x.clock.paidSeconds:null,laterCustody:later?.clock?.endedAt??null,effects,proofDiagnostics:j.proofDiagnostics.length};
}
const a=result.arms;
result.strict=a.active.effect==='custody-acquired'&&['pressure','withheld','shadow'].every(m=>a[m].effect==='observed-nondetachment');
fs.writeFileSync('arbitration-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
