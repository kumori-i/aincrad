// All evidence is supplied by the actor-owned, paid context-novelty ledger.
// This is a deliberately modest prior, not a task-goal or motor-name heuristic.
export function discountForVerb(records,verb){
 const own=records.filter(r=>r.verb===verb),distinct=new Set(own.filter(r=>r.kind==='unchanged').map(r=>r.target));
 return !own.some(r=>r.kind==='change')&&distinct.size>=4;
}
export function selectiveScores(novel,menu,views,mode){
 const os=novel.offers(menu,views),records=novel.inspect();
 const offers=os.map(o=>({...o,discounted:discountForVerb(records,o.verb)}));
 const restored=new Set(offers.filter(o=>mode==='blanket'||mode==='selective'&&!o.discounted).map(o=>o.index));
 return {menu:menu.map((c,i)=>restored.has(i)?{...c,score:c.score+1}:c),offers,restored};
}
