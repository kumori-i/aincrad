import {newChainWorld} from './chain-world.mjs';
import {createChainMemory} from './chain-memory.mjs';
import {createRelationLearner} from './relation-learner.mjs';
import {optionalMenu} from './optional-menu.mjs';
import {attestedRelation} from './relation-evidence.mjs';
import {writeFileSync} from 'node:fs';
const runs=[];
for(const law of ['turn','press'])for(let seed=3001;seed<=3064;seed++)for(const mode of ['active','native']){
 const world=newChainWorld(seed,law),learner=createRelationLearner(world.actor),memory=createChainMemory(world.actor),attempts=[],formations=[],gates=[],selected=[],offers={initiation:{all:0,known:0,outsideGap:0},continuation:{all:0,known:0,outsideGap:0}},counts={change:0,unchanged:0,unknown:0,singleRank:0};
 for(let step=1;step<=96;step++){
  const view=world.observe(),cs=optionalMenu(world,attempts,step,seed),choice=learner.choose(cs,view.objects,mode);
  const action=cs[choice.selected].action;
  for(const o of memory.opportunities(cs,view.objects,choice,learner.inspect())){offers[o.kind].all++;if(!o.selected&&o.blockedByKnown)offers[o.kind].known++;else if(!o.selected&&!o.rankable)offers[o.kind].outsideGap++;if(o.rankable)gates.push({step,...o});if(o.selected)selected.push({step,...o});}
  const r=world.act(action),x=attestedRelation(world.actor,r);counts[x.ok?x.kind:'unknown']++;if(choice.ranked)counts.singleRank++;
  learner.receive(r);const f=memory.receive(r);if(f)formations.push({step,...f});
  attempts.push({action});
 }
 runs.push({law,seed,mode,counts,formations,gates,selected,offers});
}
const compact={};
for(const mode of ['active','native']){
 const rs=runs.filter(r=>r.mode===mode),sum=f=>rs.reduce((s,r)=>s+f(r),0),kinds=['initiation','continuation'];
 compact[mode]={runs:rs.length,formedRuns:rs.filter(r=>r.formations.length).length,formations:sum(r=>r.formations.length),counts:Object.fromEntries(['change','unchanged','unknown','singleRank'].map(k=>[k,sum(r=>r.counts[k])])),...Object.fromEntries(kinds.map(k=>[k,{offers:sum(r=>r.offers[k].all),knownBlocked:sum(r=>r.offers[k].known),outsideGap:sum(r=>r.offers[k].outsideGap),gateRuns:rs.filter(r=>r.gates.some(o=>o.kind===k)).length,gates:sum(r=>r.gates.filter(o=>o.kind===k).length),distinctGates:sum(r=>new Set(r.gates.filter(o=>o.kind===k).map(o=>o.target+'|'+o.verb)).size),selectedRuns:rs.filter(r=>r.selected.some(o=>o.kind===k)).length,selected:sum(r=>r.selected.filter(o=>o.kind===k).length)}]))};
}
writeFileSync(process.argv[2]??'results.json',JSON.stringify({compact,runs},null,2)+'\n');
console.log(JSON.stringify(compact,null,2));
