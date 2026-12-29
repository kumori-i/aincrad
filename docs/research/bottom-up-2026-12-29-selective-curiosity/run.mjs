import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {newChainWorld} from './chain-world.mjs';
import {newMixedWorld} from './mixed-world.mjs';
import {createRelationLearner} from './relation-learner.mjs';
import {createChainMemory} from './chain-memory.mjs';
import {optionalMenu} from './optional-menu.mjs';
import {attestedRelation} from './relation-evidence.mjs';
const {createContextNovelty,selectiveScores}=process.env.AINCRAD_DNA_PORTABLE==='1'?await import('../../../dna/experimental.mjs'):{...await import('./context-novelty.mjs'),...await import('./selective-curiosity.mjs')};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),modes=['selective','blanket','shadow'];
const comparisons=[['selective','blanket'],['selective','shadow'],['blanket','shadow']];
function run(factory,seed,law,steps,stable){
 const arms=modes.map(mode=>{const w=factory(seed,law);return {w,mode,learner:createRelationLearner(w.actor),chain:createChainMemory(w.actor),novel:createContextNovelty(w.actor),attempts:[],formations:[],firstChain:{},counts:{offers:0,discounted:0,restored:0,retry:0,retryChange:0,retryUnchanged:0,retryUnknown:0,boostedRetry:0,changes:0,paid:0,initiationOffers:0,continuationOffers:0,initiationRankable:0,continuationRankable:0,initiationSelected:0,continuationSelected:0}};});
 const firsts={};
 for(let step=1;step<=steps;step++){
  const rows=Object.fromEntries(arms.map(a=>{
   const view=a.w.observe(),menu=optionalMenu(a.w,a.attempts,step,seed),nov=selectiveScores(a.novel,menu,view.objects,a.mode),choice=a.learner.choose(nov.menu,view.objects,'active'),action=menu[choice.selected].action,offer=nov.offers.find(o=>o.index===choice.selected),boosted=nov.restored.has(choice.selected);
   for(const o of a.chain.opportunities(nov.menu,view.objects,choice,a.learner.inspect())){
    a.counts[o.kind+'Offers']++;if(o.selected)a.counts[o.kind+'Selected']++;
    if(o.rankable){a.counts[o.kind+'Rankable']++;if(!a.firstChain[o.kind])a.firstChain[o.kind]={step,...o};}
   }
   const receipt=a.w.act(action),x=attestedRelation(a.w.actor,receipt);
   a.counts.offers+=nov.offers.length;a.counts.discounted+=nov.offers.filter(o=>o.discounted).length;a.counts.restored+=nov.restored.size;
   if(offer){a.counts.retry++;a.counts[x.ok?(x.kind==='change'?'retryChange':'retryUnchanged'):'retryUnknown']++;if(boosted)a.counts.boostedRetry++;}
   if(x.ok&&x.kind==='change')a.counts.changes++;
   a.counts.paid+=receipt.completion.result.durationSeconds;
   const formation=a.chain.receive(receipt);if(formation)a.formations.push({step,evidence:formation.evidence,firstTarget:formation.firstTarget,secondTarget:formation.secondTarget,firstVerb:formation.firstVerb,secondVerb:formation.secondVerb});
   a.learner.receive(receipt);a.novel.receive(receipt);a.attempts.push({action});
   return [a.mode,{view,menu,choice,action,offer,boosted,receipt,x,formation,discounted:nov.offers.filter(o=>o.discounted).map(o=>o.index)}];
  }));
  for(const [am,bm] of comparisons){
   const k=am+'|'+bm;if(firsts[k])continue;
   const a=rows[am],b=rows[bm];assert(same(a.view,b.view)&&same(a.menu,b.menu),'matched prefix state/menu');
   if(!same(a.action,b.action)){
    const otherUnchanged=(x,y)=>{const target=o=>o.find(v=>v.id===x.action.targetId);return !!target(y.receipt.start.objects)&&same(target(y.receipt.start.objects),target(y.receipt.settled.objects));};
    firsts[k]={step,a:a.action,b:b.action,aBoosted:a.boosted,bBoosted:b.boosted,aDiscounted:a.discounted.includes(a.choice.selected),bDiscounted:b.discounted.includes(b.choice.selected),aOutcome:a.x.ok?a.x.kind:'unknown',bOutcome:b.x.ok?b.x.kind:'unknown',aTargetChangeOnly:a.x.ok&&a.x.kind==='change'&&otherUnchanged(a,b),bTargetChangeOnly:b.x.ok&&b.x.kind==='change'&&otherUnchanged(b,a),aForm:!!a.formation,bForm:!!b.formation};
   }else assert(same(a.receipt,b.receipt),'exact same-action receipt');
  }
  if(stable){assert.equal(Object.keys(firsts).length,0);assert(arms.every(a=>a.counts.offers===0));}
 }
 return {seed,law,firsts,arms:arms.map(({mode,counts,formations,firstChain})=>({mode,counts,formations,firstChain}))};
}
const runs=[],stable=[];
for(const law of ['turn','press'])for(let seed=5001;seed<=5064;seed++)runs.push(run(newChainWorld,seed,law,96,false));
for(const law of ['turn','press'])for(let seed=5101;seed<=5132;seed++)stable.push(run(newMixedWorld,seed,law,40,true));
function summarize(rs){
 const arms=Object.fromEntries(modes.map(mode=>{
  const a=rs.map(r=>r.arms.find(x=>x.mode===mode));return [mode,{formRuns:a.filter(x=>x.formations.length).length,formations:a.reduce((s,x)=>s+x.formations.length,0),initiationGateRuns:a.filter(x=>x.firstChain.initiation).length,continuationGateRuns:a.filter(x=>x.firstChain.continuation).length,...Object.fromEntries(Object.keys(a[0].counts).map(k=>[k,a.reduce((s,x)=>s+x.counts[k],0)]))}];
 }));
 const paired=Object.fromEntries(comparisons.map(([am,bm])=>{
  const k=am+'|'+bm,as=rs.map(r=>r.arms.find(x=>x.mode===am)),bs=rs.map(r=>r.arms.find(x=>x.mode===bm)),firsts=rs.map(r=>r.firsts[k]).filter(Boolean);
  const cmp=(f)=>as.reduce((o,a,i)=>{const z=Math.sign(f(a)-f(bs[i]));o[z+1]++;return o;},[0,0,0]);
  return [k,{diverged:firsts.length,aOnlyChangeAtFirst:firsts.filter(f=>f.aTargetChangeOnly).length,bOnlyChangeAtFirst:firsts.filter(f=>f.bTargetChangeOnly).length,aFormationAtFirst:firsts.filter(f=>f.aForm).length,bFormationAtFirst:firsts.filter(f=>f.bForm).length,formationCountFewerEqualMore:cmp(a=>a.formations.length),physicalChangesFewerEqualMore:cmp(a=>a.counts.changes),futileRetriesFewerEqualMore:cmp(a=>a.counts.retryUnchanged+a.counts.retryUnknown)}];
 }));
 return {trials:rs.length,arms,paired};
}
const compact={linked:summarize(runs),stable:summarize(stable)};
writeFileSync(process.argv[2]??'results.json',JSON.stringify({compact,runs,stable},null,2)+'\n');
console.log(JSON.stringify(compact,null,2));
