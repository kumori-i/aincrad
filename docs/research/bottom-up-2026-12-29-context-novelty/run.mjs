import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {newChainWorld} from './chain-world.mjs';
import {newMixedWorld} from './mixed-world.mjs';
import {createRelationLearner} from './relation-learner.mjs';
import {createChainMemory} from './chain-memory.mjs';
import {createContextNovelty} from './context-novelty.mjs';
import {optionalMenu} from './optional-menu.mjs';
import {attestedRelation} from './relation-evidence.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function runPair(factory,seed,law,steps,stable){
 const arms=['active','shadow'].map(mode=>{
  const w=factory(seed,law);return {w,mode,learner:createRelationLearner(w.actor),chain:createChainMemory(w.actor),novel:createContextNovelty(w.actor),attempts:[],formations:[],counts:{offers:0,offerSteps:0,retry:0,retryChange:0,retryUnchanged:0,retryUnknown:0,changes:0,other:0},gates:[]};
 });
 let first=null;
 for(let step=1;step<=steps;step++){
  const rows=arms.map(a=>{
   const view=a.w.observe(),menu=optionalMenu(a.w,a.attempts,step,seed),nov=a.novel.score(menu,view.objects,a.mode),choice=a.learner.choose(nov.menu,view.objects,'active'),action=menu[choice.selected].action,offer=nov.offers.find(o=>o.index===choice.selected),receipt=a.w.act(action),x=attestedRelation(a.w.actor,receipt);
   a.counts.offers+=nov.offers.length;if(nov.offers.length)a.counts.offerSteps++;
   if(offer){a.counts.retry++;a.counts[x.ok?(x.kind==='change'?'retryChange':'retryUnchanged'):'retryUnknown']++;a.gates.push({step,priorEvent:offer.priorEvent,target:offer.target,verb:offer.verb,outcome:x.ok?x.kind:'unknown'});}
   a.counts[x.ok&&x.kind==='change'?'changes':'other']++;
   const f=a.chain.receive(receipt);if(f)a.formations.push({step,evidence:f.evidence,firstTarget:f.firstTarget,secondTarget:f.secondTarget,firstVerb:f.firstVerb,secondVerb:f.secondVerb});
   a.learner.receive(receipt);a.novel.receive(receipt);a.attempts.push({action});
   return {view,menu,choice,action,offer,receipt,x,formation:f};
  });
  if(!first){
   const [a,b]=rows;assert(same(a.view,b.view)&&same(a.menu,b.menu),'matched prefix state/menu');
   if(!same(a.action,b.action)){
    first={step,active:a.action,shadow:b.action,activeOffer:!!a.offer,priorEvent:a.offer?.priorEvent??null,activeOutcome:a.x.ok?a.x.kind:'unknown',shadowOutcome:b.x.ok?b.x.kind:'unknown',sameTarget:a.action.targetId===b.action.targetId};
    const target=o=>o.find(v=>v.id===a.action.targetId);first.shadowSameBody=!!target(b.receipt.start.objects)&&same(target(b.receipt.start.objects),target(b.receipt.settled.objects));
    first.strict=first.activeOffer&&first.activeOutcome==='change'&&first.shadowSameBody;
    first.formedAtDivergence=!!a.formation;
   }else assert(same(a.receipt,b.receipt),'same action exact receipt');
  }
  if(stable){assert(!first);assert.equal(arms[0].counts.offers,0);assert.equal(arms[1].counts.offers,0);}
 }
 return {seed,law,first,arms:arms.map(({mode,counts,formations,gates})=>({mode,counts,formations,gates}))};
}
const runs=[],stable=[];
for(const law of ['turn','press'])for(let seed=4001;seed<=4064;seed++)runs.push(runPair(newChainWorld,seed,law,96,false));
for(const law of ['turn','press'])for(let seed=4101;seed<=4132;seed++)stable.push(runPair(newMixedWorld,seed,law,40,true));
const summarize=rs=>{
 const arms=Object.fromEntries(['active','shadow'].map(mode=>{
  const a=rs.map(r=>r.arms.find(x=>x.mode===mode));return [mode,{formRuns:a.filter(x=>x.formations.length).length,formations:a.reduce((s,x)=>s+x.formations.length,0),...Object.fromEntries(Object.keys(a[0].counts).map(k=>[k,a.reduce((s,x)=>s+x.counts[k],0)]))}];
 }));
 return {pairs:rs.length,diverged:rs.filter(r=>r.first).length,strictFirst:rs.filter(r=>r.first?.strict).length,strictFirstForm:rs.filter(r=>r.first?.strict&&r.first.formedAtDivergence).length,activeOnlyForm:rs.filter(r=>r.arms[0].formations.length&&!r.arms[1].formations.length).length,shadowOnlyForm:rs.filter(r=>r.arms[1].formations.length&&!r.arms[0].formations.length).length,bothForm:rs.filter(r=>r.arms.every(a=>a.formations.length)).length,neitherForm:rs.filter(r=>r.arms.every(a=>!a.formations.length)).length,changesPair:{fewer:rs.filter(r=>r.arms[0].counts.changes<r.arms[1].counts.changes).length,equal:rs.filter(r=>r.arms[0].counts.changes===r.arms[1].counts.changes).length,more:rs.filter(r=>r.arms[0].counts.changes>r.arms[1].counts.changes).length},arms};
};
const compact={linked:summarize(runs),stable:summarize(stable)};
writeFileSync(process.argv[2]??'results.json',JSON.stringify({compact,runs,stable},null,2)+'\n');
console.log(JSON.stringify(compact,null,2));
