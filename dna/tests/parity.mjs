import assert from 'node:assert/strict';
import {createRelationLearner} from '../index.mjs';
import {createRelationLearner as frozen} from '../../docs/research/bottom-up-2026-12-29-reversal-relation/relation-learner.mjs';
import {optionalMenu} from '../../docs/research/bottom-up-2026-12-29-reversal-relation/optional-menu.mjs';
import {newMixedWorld} from '../../docs/research/bottom-up-2026-12-29-mixed-relation/mixed-world.mjs';
import {newReversalWorld} from '../../docs/research/bottom-up-2026-12-29-reversal-relation/reversal-world.mjs';
import {newChainWorld} from '../../docs/research/bottom-up-2026-12-29-linked-relation/chain-world.mjs';
import {readFileSync} from 'node:fs';
assert.deepEqual(readFileSync(new URL('../adapters/relation-evidence.mjs',import.meta.url)),readFileSync(new URL('../../docs/research/bottom-up-2026-12-29-reversal-relation/relation-evidence.mjs',import.meta.url)));
const summary={};
for(const [name,world,first,steps,arms] of [
 ['mixed',newMixedWorld,1001,40,['active','native','withheld']],
 ['reversal',newReversalWorld,2001,56,['active','native','withheld','stale','stable']],
 ['linked',newChainWorld,3001,96,['active','native']]
]){
 const result={runs:0,decisions:0,ranks:0};
 for(const law of ['turn','press'])for(let seed=first;seed<first+64;seed++)for(const arm of arms){
  const w=world(seed,law,name==='reversal'?{reverse:arm!=='stable'}:undefined),old=frozen(w.actor),ported=createRelationLearner(w.actor),attempts=[];
  for(let i=1;i<=steps;i++){
   const view=w.observe(),cs=optionalMenu(w,attempts,i,seed),mode=arm==='native'?'native':'active';
   const a=old.choose(cs,view.objects,mode),b=ported.choose(cs,view.objects,mode);
   assert.deepEqual(b,a,`${name}/${seed}/${law}/${arm}/${i} choice`);
   const action=cs[a.selected].action,receipt=w.act(action),mask=arm==='withheld'||arm==='stale'&&i>16;
   assert.deepEqual(ported.receive(receipt,{mask}),old.receive(receipt,{mask}));
   assert.deepEqual(ported.inspect(),old.inspect());
   attempts.push({action});result.decisions++;if(a.ranked)result.ranks++;
  }result.runs++;
 }
 summary[name]=result;
}
console.log(JSON.stringify(summary,null,2));
