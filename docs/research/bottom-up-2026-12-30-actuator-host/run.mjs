import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {createExperienceLearner} from '../../../dna/index.mjs';
import {newHingeWorld,optionalMenu} from './hinge-world.mjs';
import {hingeAdapter} from './hinge-adapter.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const state=(v,id)=>v.joints.find(x=>x.id===id);
function run(seed,orientation){
 const arms=['active','shadow','masked'].map(mode=>{const w=newHingeWorld(seed,orientation),memory=createExperienceLearner(w.actor,hingeAdapter);assert.equal(memory.inspect().length,0);return {mode,w,memory,attempts:[],changes:[],ranks:0,rankChanges:0,unknown:0,first:null,last:null};});
 let gate=null;
 for(let step=1;step<=48;step++){
  const rows=arms.map(a=>{
   const view=a.w.observe(),menu=optionalMenu(a.w,a.attempts,step,seed),choice=a.memory.choose(menu,view.joints,a.mode==='shadow'?'shadow':'active'),action=menu[choice.selected].action;
   if(choice.ranked){
    assert(a.mode==='active'&&choice.evidence.event<step&&choice.evidence.target!==action.targetId&&choice.evidence.verb===action.type&&choice.evidence.kind==='change'&&choice.evidence.cue===hingeAdapter.contextFor(view.joints,action.targetId));
    assert(!a.attempts.some(x=>x.targetId===action.targetId));
    a.ranks++;
   }
   const receipt=a.w.act(action),x=hingeAdapter.attest(a.w.actor,receipt);
   const learned=a.memory.receive(receipt,{mask:a.mode==='masked'});
   if(a.mode==='masked')assert.equal(a.memory.inspect().length,0);
   else if(x.ok)assert(same(learned,x));
   if(x.ok&&x.kind==='change'){
    a.changes.push({step,...x,from:state(view,x.target).angle,to:state(receipt.settled,x.target).angle});
    if(choice.ranked)a.rankChanges++;
   }
   if(!x.ok)a.unknown++;
   a.attempts.push(action);a.last=receipt.settled;
   return {view,menu,choice,action,receipt,x};
  });
  const [a,b,c]=rows;
  assert(same(b,c),'both controls must have exact same choices and sensor receipts');
  if(!gate){
   assert(same(a.view,b.view)&&same(a.menu,b.menu)&&same(a.choice.base,b.choice.base),'unmatched prefix');
   if(a.choice.ranked){
    const target=a.action.targetId;
    assert(a.choice.selected!==b.choice.selected&&b.choice.selected===b.choice.base.index);
    const before=state(a.view,target),after=state(a.receipt.settled,target),control=state(b.receipt.settled,target);
    gate={step,target,action:a.action,incumbent:b.action,menu:a.menu,evidence:a.choice.evidence,gap:a.choice.gap,before,after,control,active:a.x,shadow:b.x,strict:a.x.ok&&a.x.kind==='change'&&same(before,control),activeAt:a.receipt.settled.elapsed};
   }else assert(same(a,b),'before any use all arms must be identical');
  }
 }
 if(gate){
  const match=x=>x.target===gate.target&&x.from===gate.before.angle&&Math.sign(x.to-x.from)===Math.sign(gate.after.angle-gate.before.angle)&&x.step>=gate.step;
  gate.later=arms.map(a=>({mode:a.mode,matching:a.changes.find(match)??null,censoredAt:a.last.elapsed}));
 }
 return {seed,orientation,gate,arms:arms.map(a=>({mode:a.mode,ranks:a.ranks,rankChanges:a.rankChanges,unknown:a.unknown,changes:a.changes.length,newTargetsChanged:new Set(a.changes.map(x=>x.target)).size,effort:a.last.effort,energy:a.last.energy}))};
}
const runs=[];
for(const orientation of [-1,1])for(let seed=8001;seed<=8064;seed++)runs.push(run(seed,orientation));
const gates=runs.filter(r=>r.gate),strict=gates.filter(r=>r.gate.strict),deltas=strict.flatMap(r=>r.gate.later[1].matching?[r.gate.later[1].matching.at-r.gate.activeAt]:[]);
const summary={runs:runs.length,gates:gates.length,noGate:runs.length-gates.length,strictFirst:strict.length,firstPaid:gates.filter(r=>r.gate.active.ok&&r.gate.active.kind==='change').length,controlsLater:deltas.length,controlsCensored:strict.length-deltas.length,seconds:{min:deltas.length?Math.min(...deltas):null,max:deltas.length?Math.max(...deltas):null,mean:deltas.length?deltas.reduce((s,x)=>s+x,0)/deltas.length:null},byOrientation:Object.fromEntries([-1,1].map(o=>[o,{gate:gates.filter(r=>r.orientation===o).length,strict:strict.filter(r=>r.orientation===o).length}])),totals:Object.fromEntries(['active','shadow','masked'].map(m=>[m,Object.fromEntries(['ranks','rankChanges','unknown','changes','newTargetsChanged','effort','energy'].map(k=>[k,Math.round(runs.reduce((s,r)=>s+r.arms.find(a=>a.mode===m)[k],0)*1e6)/1e6]))]))};
writeFileSync(process.argv[2]??'results.json',JSON.stringify({summary,runs},null,2)+'\n');console.log(JSON.stringify(summary,null,2));
