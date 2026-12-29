import {newChainWorld} from './chain-world.mjs';
import {createRelationLearner} from './relation-learner.mjs';
import {optionalMenu} from './optional-menu.mjs';
import {attestedRelation,pairContext} from './relation-evidence.mjs';
const report={};
for(const mode of ['active','native']){
 const out={firstAndSecondChanges:0,priorFailedSameAction:0,within64:0,changedTripletContinuity:0,openAtEndAfterFailureAndFirst:0,eligibleAfterFirst:0,retriedAfterFirst:0,allMenus:0,examples:[]};
 for(const law of ['turn','press'])for(let seed=3001;seed<=3064;seed++){
  const w=newChainWorld(seed,law),l=createRelationLearner(w.actor),trace=[],attempts=[];
  for(let step=1;step<=96;step++){
   const view=w.observe(),cs=optionalMenu(w,attempts,step,seed),d=l.choose(cs,view.objects,mode),action=cs[d.selected].action,r=w.act(action),x=attestedRelation(w.actor,r);l.receive(r);trace.push({step,action,x,start:r.start.objects,end:r.settled.objects});attempts.push({action});out.allMenus++;
  }
  for(const first of trace.filter(z=>z.x.kind==='change')){
   const other=first.start.filter(o=>{if(o.id===first.x.target)return false;const p=pairContext(first.start,o.id),q=pairContext(first.end,o.id);return p?.neighbor.id===first.x.neighbor&&q?.neighbor.id===first.x.neighbor&&p.band==='separated'&&q.key===p.key;});
   for(const obj of other){
    const ids=[first.x.target,obj.id,first.x.neighbor],poses=(z,which)=>JSON.stringify(ids.map(id=>z[which].find(o=>o.id===id)));
    const prior=trace.filter(z=>z.step<first.step&&z.x.kind==='unchanged'&&z.x.target===obj.id&&z.x.neighbor===first.x.neighbor&&poses(z,'end')===poses(first,'start')&&trace.slice(z.step,first.step-1).every(y=>poses(y,'start')===poses(first,'start')&&poses(y,'end')===poses(first,'start')));
    const later=trace.filter(z=>z.step>first.step&&z.x.target===obj.id&&z.x.neighbor===first.x.neighbor&&z.x.kind==='change');
    if(later.length)out.firstAndSecondChanges++;
    for(const end of later){
     const fail=prior.filter(z=>z.x.verb===end.x.verb).at(-1);if(!fail)continue;out.priorFailedSameAction++;if(end.step-fail.step>64)continue;out.within64++;
     if(poses(fail,'end')===poses(first,'start')&&poses(first,'end')===poses(end,'start')){out.changedTripletContinuity++;if(out.examples.length<3)out.examples.push({seed,law,steps:[fail.step,first.step,end.step],ids});}
    }
    // Opportunity audit uses actual failed verbs, not hidden effective motor:
    // at least one previously failed action on an unchanged neighbor, then
    // a visible change of another body sharing that neighbor.
    if(prior.length){out.eligibleAfterFirst++;const after=trace.filter(z=>z.step>first.step&&z.action.targetId===obj.id&&prior.some(p=>p.action.type===z.action.type));if(after.length)out.retriedAfterFirst++;if(!later.length&&trace.at(-1).end.find(o=>o.id===obj.id).position.x===obj.position.x&&trace.at(-1).end.find(o=>o.id===obj.id).position.y===obj.position.y)out.openAtEndAfterFailureAndFirst++;}
   }
  }
 }
 report[mode]=out;
}
console.log(JSON.stringify(report,null,2));
