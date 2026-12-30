import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {newTravelWorld,optionalMenu} from './travel-world.mjs';
import {createChainMemory} from './chain-memory.mjs';
import {createContextNovelty} from './context-novelty.mjs';
import {createRelationLearner} from './relation-learner.mjs';
import {selectiveScores} from './selective-curiosity.mjs';
import {attestedRelation} from './relation-evidence.mjs';
import {attestTravel} from './travel-proof.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function run(seed,law){
 const arms=[true,false].map(retain=>{const w=newTravelWorld(seed,law);return {w,retain,chain:createChainMemory(w.actor,{retainAcrossTravel:retain}),novel:createContextNovelty(w.actor),learner:createRelationLearner(w.actor),attempts:[],seen:new Map(w.observe().objects.map(o=>[o.id,0])),moves:[],formations:[],first:{},counts:{moves:0,movesAfterChain:0,movesRetained:0,newBodiesAfterChain:0,formations:0,physicalChanges:0,crossAreaOffers:0,crossAreaInitiation:0,crossAreaContinuation:0,crossAreaRankable:0,crossAreaRankableMoveBase:0,crossAreaSelected:0,unseenOffers:0,unseenRankable:0,unseenRankableMoveBase:0,unseenSelected:0,unseenSelectedChange:0,unseenInitiationRankable:0,unseenContinuationRankable:0}};});
 for(let step=1;step<=144;step++){
  const rows=arms.map(a=>{
   const view=a.w.observe(),menu=optionalMenu(a.w,a.attempts,step,seed),nov=selectiveScores(a.novel,menu,view.objects,'selective'),choice=a.learner.choose(nov.menu,view.objects,'active'),action=menu[choice.selected].action;
   const offers=a.chain.opportunities(nov.menu,view.objects,choice,a.learner.inspect()).filter(o=>o.sourcePosition&&!same(o.sourcePosition,view.position)&&a.moves.some(m=>m.event>o.proof[2]&&m.event<step));
   const reveal=o=>a.moves.find(m=>m.event===a.seen.get(o.first)&&m.event===a.seen.get(o.second)&&m.event>o.proof[2]&&same(m.to,view.position));
   const strict=offers.filter(o=>!!reveal(o));
   a.counts.crossAreaOffers+=offers.length;
   for(const o of offers){a.counts[o.kind==='initiation'?'crossAreaInitiation':'crossAreaContinuation']++;if(o.rankable){a.counts.crossAreaRankable++;if(action.type==='move')a.counts.crossAreaRankableMoveBase++;}if(o.selected)a.counts.crossAreaSelected++;}
   a.counts.unseenOffers+=strict.length;
   for(const o of strict){
    if(o.rankable){a.counts.unseenRankable++;if(action.type==='move')a.counts.unseenRankableMoveBase++;a.counts[o.kind==='initiation'?'unseenInitiationRankable':'unseenContinuationRankable']++;if(!a.first[o.kind])a.first[o.kind]={step,...o,position:view.position,native:action,seen:[a.seen.get(o.first),a.seen.get(o.second)],travel:reveal(o)};}
    if(o.selected)a.counts.unseenSelected++;
   }
   const r=a.w.act(action),x=action.type==='move'?attestTravel(a.w.actor,r):attestedRelation(a.w.actor,r),priorChains=a.chain.inspect();
   if(action.type==='move'){
    assert(x.ok,'paid actual move');
    a.counts.moves++;if(priorChains.length)a.counts.movesAfterChain++;a.moves.push(x);
    const fresh=r.end.objects.filter(o=>!a.seen.has(o.id));
    if(priorChains.length)a.counts.newBodiesAfterChain+=fresh.length;
    for(const o of fresh)a.seen.set(o.id,step);
   }else if(x.ok&&x.kind==='change'){
    a.counts.physicalChanges++;a.counts.unseenSelectedChange+=strict.filter(o=>o.selected).length;
   }
   const f=a.chain.receive(r);if(f){a.counts.formations++;a.formations.push({event:step,position:view.position,evidence:f.evidence,first:f.firstTarget,second:f.secondTarget});}
   if(action.type==='move'&&priorChains.length&&a.chain.inspect().length)a.counts.movesRetained++;
   a.novel.receive(r);a.learner.receive(r);a.attempts.push({action});
   return {view,menu,choice,receipt:r};
  });
  assert(same(rows[0],rows[1]),'retention shadow may not alter action or actual receipts');
 }
 return {seed,law,arms:arms.map(({retain,counts,first,formations,moves})=>({retain,counts,first,formations,moves}))};
}
const runs=[];for(const law of ['turn','press'])for(let seed=6001;seed<=6064;seed++)runs.push(run(seed,law));
const compact=Object.fromEntries([true,false].map(retain=>{const rs=runs.map(r=>r.arms.find(a=>a.retain===retain));return [retain?'retained':'withheld',{runs:rs.length,formedRuns:rs.filter(r=>r.formations.length).length,movedRuns:rs.filter(r=>r.moves.length).length,movedAfterChainRuns:rs.filter(r=>r.counts.movesAfterChain).length,retainedTravelRuns:rs.filter(r=>r.counts.movesRetained).length,newBodiesAfterChainRuns:rs.filter(r=>r.counts.newBodiesAfterChain).length,crossAreaOfferRuns:rs.filter(r=>r.counts.crossAreaOffers).length,unseenRankableRuns:rs.filter(r=>r.counts.unseenRankable).length,unseenInitiationRuns:rs.filter(r=>r.first.initiation).length,unseenContinuationRuns:rs.filter(r=>r.first.continuation).length,...Object.fromEntries(Object.keys(rs[0].counts).map(k=>[k,rs.reduce((s,r)=>s+r.counts[k],0)]))}];}));
writeFileSync(process.argv[2]??'results.json',JSON.stringify({compact,runs},null,2)+'\n');console.log(JSON.stringify(compact,null,2));
