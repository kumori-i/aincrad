import {CONFIG,NPC_RULES} from './source/src/config.js';
import {BIOLOGY_RULES} from './source/src/biology-config.js';
import {bodySignals} from './source/src/interoception.js';
import {rememberedCells,rememberedEdges,tilePoint,perceive} from './source/src/perception.js';
import {createKnownRouteIndex} from './source/src/navigation.js';
import {timeoutRouteBlocks} from './source/src/timeout-route-evidence.js';
import {ozarkAgentWorld} from './source/src/ozark-agent-world.js';
import {distance} from './source/src/world.js';
export function qualifiedAnchor(cells,position,anchor){
 return anchor&&cells[anchor]?.walkable&&distance(position,tilePoint(anchor))<160?anchor:null;
}
export function inspectAnchor(n,environment,t){
 if(n.lifecycle!=='AWAKE'||bodySignals(n).sleep!=='awake')return null;
 const actual=n.navigationAnchor??null,cells=rememberedCells(n),edges=rememberedEdges(n),b=bodySignals(n);
 const sensed=perceive(n,environment),ground=ozarkAgentWorld(n)?.observe(n.position).ground??null;
 const qualified=qualifiedAnchor(cells,n.position,actual),blocks=timeoutRouteBlocks(n);
 const slowed=['winded','exhausted'].includes(b.stamina)||b.fatigue==='exhausted'||b.energy==='depleted'||b.sleepiness==='groggy';
 const speed=Math.min(CONFIG.walkSpeed*(slowed?BIOLOGY_RULES.exhaustionWalkMultiplier:1),1/(n.cognition?.travel?.secondsPerUnit||1/CONFIG.walkSpeed));
 const local=Object.values(cells).filter(c=>c.walkable&&distance(c,n.position)>45&&distance(c,n.position)<900);
 const inspect=start=>{
  const model=createKnownRouteIndex(cells,n.position,edges,n.elapsed,start,blocks);
  const paths=[];
  for(const c of local){const r=model.metrics(c,30);if(r&&r.returnedLength<speed*(NPC_RULES.maxActionSeconds-1))paths.push({key:c.key,returnedLength:r.returnedLength,terrain:c.terrain});}
  return {count:paths.length,first:paths.slice(0,5)};
 };
 return {t,actor:n.id,at:n.elapsed,epoch:n.epoch,position:{...n.position},body:b,ground,actual,qualified,anchorDistance:actual&&cells[actual]?distance(n.position,tilePoint(actual)):null,anchorStillObserved:!!cells[actual]?.walkable,observedCellCount:Object.keys(cells).length,visibleCellCount:sensed.cells.length,visibleWater:sensed.sources.map(x=>({id:x.id,x:x.x,y:x.y,distance:distance(x,n.position)})),knownWater:Object.values(n.memory.sources).filter(x=>x.available!==false&&(x.retryAfter||0)<=n.elapsed).map(x=>({id:x.id,distance:distance(x,n.position)})).sort((a,b)=>a.distance-b.distance).slice(0,8),raw:inspect(actual),consistent:inspect(qualified)};
}
