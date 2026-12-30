import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {newTravelWorld,optionalMenu} from './travel-world.mjs';
import {createChainMemory} from './chain-memory.mjs';
import {createContextNovelty} from './context-novelty.mjs';
import {createRelationLearner} from './relation-learner.mjs';
import {selectiveScores} from './selective-curiosity.mjs';
import {attestedRelation,pairContext} from './relation-evidence.mjs';
import {attestTravel} from './travel-proof.mjs';
import {continuationGate} from './choice.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const expected=JSON.parse(readFileSync(new URL('./expected-first.json',import.meta.url)));
function run(seed,law){
 const arms=['active','shadow','withheld'].map(mode=>{const w=newTravelWorld(seed,law);return {mode,w,chain:createChainMemory(w.actor,{retainAcrossTravel:mode!=='withheld'}),novel:createContextNovelty(w.actor),learner:createRelationLearner(w.actor),attempts:[],seen:new Map(w.observe().objects.map(o=>[o.id,0])),moves:[],used:false,changes:[],paid:0,last:null};});
 let gate=null,firstAny=null; 
 for(let step=1;step<=144;step++){
  const rows=arms.map(a=>{
   const view=a.w.observe(),menu=optionalMenu(a.w,a.attempts,step,seed),nov=selectiveScores(a.novel,menu,view.objects,'selective'),native=a.learner.choose(nov.menu,view.objects,'active');
   const offers=a.chain.opportunities(nov.menu,view.objects,native,a.learner.inspect());
   const g=continuationGate({offers,menu:nov.menu,native,position:view.position,seen:a.seen,moves:a.moves,used:a.used});
   if(g&&a.mode==='shadow'&&!firstAny)firstAny={step,g};
   const selected=a.mode==='active'&&g?g.index:native.selected;
   if(g&&a.mode==='active')a.used=true;
   const action=nov.menu[selected].action,r=a.w.act(action),x=action.type==='move'?attestTravel(a.w.actor,r):attestedRelation(a.w.actor,r);
   if(action.type==='move'){
    assert(x.ok);a.moves.push(x);for(const o of r.end.objects)if(!a.seen.has(o.id))a.seen.set(o.id,step);
   }else if(x.ok&&x.kind==='change')a.changes.push({step,...x});
   a.chain.receive(r);a.novel.receive(r);a.learner.receive(r);a.attempts.push({action});a.paid+=r.completion.result.durationSeconds;a.last=r;
   return {view,menu:nov.menu,native,g,selected,action,r,x};
  });
  const [a,b,c]=rows;
  const common=r=>({view:r.view,menu:r.menu,native:r.native,selected:r.selected,action:r.action,r:r.r,x:r.x});
  assert(same(common(b),common(c)),'control divergence');
  if(!gate){
   assert(same(a.view,b.view)&&same(a.menu,b.menu)&&same(a.native,b.native)&&same(a.g,b.g),'unmatched first gate');
   if(a.g){
    assert(!c.g,'travel withholding still offered continuation');
    assert(a.selected!==b.selected&&b.selected===b.native.selected&&c.selected===c.native.selected);
    const target=a.g.target,ctx=pairContext(a.view.objects,target),after=pairContext(a.r.settled.objects,target),control=pairContext(b.r.settled.objects,target);
    assert(ctx&&after&&control&&ctx.neighbor.id===a.g.neighbor);
    gate={step,choice:a.g,position:a.view.position,native:b.action,menu:a.menu,priorPaid:a.view.effort,active:a.x,shadow:b.x,withheld:c.x,activeChange:a.x.ok&&a.x.kind==='change'&&a.x.target===target&&a.x.neighbor===a.g.neighbor&&after.band!==ctx.band,controlUnchanged:same(ctx.subject,control.subject)&&same(ctx.neighbor,control.neighbor)&&ctx.band===control.band,beforeBand:ctx.band,afterBand:after.band,activeAt:a.r.end.elapsed,activeEffort:a.r.end.effort};
   }else assert(same(common(a),common(b)),'pre-gate divergence');
  }
 }
 const e=expected.find(e=>e.seed===seed&&e.law===law);
 assert.equal(gate?.step??null,e?.step??null,'calibration opportunity timing');
 assert.equal(firstAny?.step??null,e?.step??null,'shadow opportunity timing');
 if(gate){
  assert(same(gate.native,e.native)&&same(gate.position,e.arrival),'calibration choice and position');
 }
 if(gate){
  const match=x=>x.target===gate.choice.target&&x.neighbor===gate.choice.neighbor&&x.from===gate.beforeBand&&x.to===gate.afterBand&&x.step>=gate.step;
  gate.later=arms.map(a=>({mode:a.mode,matching:a.changes.find(match)??null,horizon:a.last.settled.elapsed,effort:a.paid,totalChanges:a.changes.length}));
 }
 return {seed,law,gate,totals:arms.map(a=>({mode:a.mode,changes:a.changes.length,paid:a.paid,moves:a.moves.length}))};
}
const runs=[];for(const law of ['turn','press'])for(let seed=6001;seed<=6064;seed++)runs.push(run(seed,law));
const gates=runs.filter(r=>r.gate),strict=gates.filter(r=>r.gate.activeChange&&r.gate.controlUnchanged);
const deltas=strict.flatMap(r=>{const x=r.gate.later[1].matching;return x?[x.at-r.gate.activeAt]:[]});
const compact={runs:runs.length,gateRuns:gates.length,noGate:runs.length-gates.length,paidChanges:gates.filter(r=>r.gate.activeChange).length,strictImmediate:strict.length,controlLater:deltas.length,controlCensored:strict.length-deltas.length,positiveSeconds:deltas.filter(d=>d>0).length,deltaSeconds:{min:deltas.length?Math.min(...deltas):null,max:deltas.length?Math.max(...deltas):null,mean:deltas.length?deltas.reduce((a,b)=>a+b,0)/deltas.length:null},totals:Object.fromEntries(['active','shadow','withheld'].map(mode=>[mode,Object.fromEntries(['changes','paid','moves'].map(k=>[k,runs.reduce((s,r)=>s+r.totals.find(a=>a.mode===mode)[k],0)]))]))};
writeFileSync(process.argv[2]??'results.json',JSON.stringify({compact,runs},null,2)+'\n');console.log(JSON.stringify(compact,null,2));
