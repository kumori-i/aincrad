const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Only re-rank an already feasible optional continuation after attested travel.
// This does not create a destination, movement, object, motor, or care choice.
export function continuationGate({offers,menu,native,position,seen,moves,used=false,care=false,isTravel}){
 const base=menu[native.selected];
 if(used||care||!base||typeof isTravel!=='function'||isTravel(base.action)||native.ranked)return null;
 const eligible=[];
 for(const o of offers){
  if(o.kind!=='continuation'||!o.rankable||o.blockedByKnown||!(o.gap>0&&o.gap<1.5)||same(o.sourcePosition,position))continue;
  if(!Array.isArray(o.proof)||o.proof.length!==3||!o.proof.every(Number.isSafeInteger)||!(o.proof[0]<o.proof[1]&&o.proof[1]<o.proof[2]))continue;
  const m=moves.find(m=>m.ok&&m.event===seen.get(o.first)&&m.event===seen.get(o.second)&&m.event===seen.get(o.neighbor)&&m.event>o.proof[2]&&same(m.to,position));
  const ix=menu.findIndex(c=>c.action.type===o.verb&&c.action.targetId===o.target);
  if(!m||ix<0||ix===native.selected||o.target!==o.second||isTravel(menu[ix].action)||base.score-menu[ix].score!==o.gap)continue;
  eligible.push({...o,index:ix,travel:m});
 }
 return eligible.sort((a,b)=>a.gap-b.gap||a.index-b.index)[0]??null;
}
