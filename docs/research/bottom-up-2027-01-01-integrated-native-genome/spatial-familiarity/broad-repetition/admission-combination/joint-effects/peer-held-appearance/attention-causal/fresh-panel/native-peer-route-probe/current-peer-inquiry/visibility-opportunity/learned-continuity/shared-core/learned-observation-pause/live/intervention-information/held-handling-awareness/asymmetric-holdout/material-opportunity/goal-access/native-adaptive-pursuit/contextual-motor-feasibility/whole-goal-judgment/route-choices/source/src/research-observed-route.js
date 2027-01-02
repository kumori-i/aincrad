// Research-only observed route alternatives. Same native move endpoint,
// bounded candidate searches over the individual's remembered cells and
// experienced blocks. The host issues a one-use identity/epoch/time
// permit for one of its own projected paths; never trust a caller path.
// No default action, hidden terrain lookup, or saved-world change.
import {hasResearchGoalAccess} from './research-goal-access.js';
import {observedMotorPlan} from './research-motor-feasibility.js';
import {rememberedCells,rememberedEdges,tileKey,tilePoint,actorLineOfSight} from './perception.js';
import {knownRoute} from './navigation.js';
import {timeoutRouteBlocks} from './timeout-route-evidence.js';
import {bodySignals} from './interoception.js';
import {CONFIG,NPC_RULES} from './config.js';
import {BIOLOGY_RULES} from './biology-config.js';
import {hasPendingRecoveryRoute} from './movement-recovery.js';
const slots=new WeakMap(),permits=new WeakMap(),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),point=p=>({x:p.x,y:p.y});
export const OBSERVED_ROUTE_MENU_RULES=Object.freeze({maximumStarts:6,maximumExcludedEdges:8,maximumOptions:15});
export function registerResearchObservedRoute(npc,choose){if(!hasResearchGoalAccess(npc)||slots.has(npc)||typeof choose!=='function')throw Error('scoped route research callback required');const slot={epoch:npc.epoch,scene:npc.scene,discovery:npc.discovery,choose};slots.set(npc,slot);return()=>slots.delete(npc);}
const live=npc=>{const s=slots.get(npc);return s&&hasResearchGoalAccess(npc)&&s.epoch===npc.epoch&&s.scene===npc.scene&&s.discovery===npc.discovery?s:null;};
export const hasResearchObservedRoute=npc=>!!live(npc);
function nativeAnchor(npc,cells){return npc.navigationAnchor&&cells[npc.navigationAnchor]?.walkable&&dist(npc.position,tilePoint(npc.navigationAnchor))<160?npc.navigationAnchor:null;}
function menu(npc,action){
 if(action?.type!=='move'||!action.target||hasPendingRecoveryRoute(npc))return null;
 const cells=rememberedCells(npc),edges=rememberedEdges(npc),directed=timeoutRouteBlocks(npc),anchor=nativeAnchor(npc,cells),target=action.target,c=cells[tileKey(target)];
 if(!c?.walkable||c.x!==target.x||c.y!==target.y||c.observedAt>npc.elapsed)return null;
 const b=bodySignals(npc),slowed=['winded','exhausted'].includes(b.stamina)||b.fatigue==='exhausted'||b.energy==='depleted'||b.sleepiness==='groggy';
 const speed=Math.min(CONFIG.walkSpeed*(slowed?BIOLOGY_RULES.exhaustionWalkMultiplier:1),1/(npc.cognition?.travel?.secondsPerUnit||1/CONFIG.walkSpeed)),limit=speed*(NPC_RULES.maxActionSeconds-1);
 const options=[],seen=new Set(),add=(start,extra,origin)=>{
  let blocks=directed;if(extra){blocks=new Set(directed??[]);blocks.add(extra);}
  const path=knownRoute(cells,npc.position,target,30,edges,npc.elapsed,start,blocks);
  if(!path?.length||!same(path.at(-1),target))return;
  const normalized=path.map(point),key=JSON.stringify(normalized);if(seen.has(key))return;
  let from=npc.position,cost=0;for(const p of normalized){cost+=dist(from,p);from=p;}if(!Number.isFinite(cost)||cost<=0||cost>=limit)return;
  if(origin==='visible-entry'&&!same(normalized[0],tilePoint(start)))return;
  seen.add(key);options.push({action:{type:'move',target:point(target)},origin,recipe:{start,extra},cost,path:normalized,observedPlan:observedMotorPlan(npc,normalized,'move')});
 };
 add(anchor,null,'native');if(!options.length||options[0].origin!=='native')return null;
 // Nearby visually observed candidate entry waypoints, not a physical-law
 // oracle. Native swept movement still determines the realized outcome.
 const now=npc.elapsed,atKey=tileKey(npc.position);
 const candidates=Object.values(cells).filter(v=>v.scene===npc.scene&&v.walkable&&v.observedAt<=now&&dist(v,npc.position)>6&&dist(v,npc.position)<NPC_RULES.tileSize*2&&actorLineOfSight(npc,npc.position,v)&&!(edges[[atKey,v.key].sort().join('>')]?.retryAfter>now)&&!(edges[[v.key,v.key].sort().join('>')]?.retryAfter>now)&&!directed?.has(`${atKey}>${v.key}`)).sort((a,b)=>dist(a,npc.position)-dist(b,npc.position)||a.key.localeCompare(b.key));
 for(const v of candidates.slice(0,OBSERVED_ROUTE_MENU_RULES.maximumStarts))add(v.key,null,'visible-entry');
 // Alternative suffixes: omit one known base edge in a *scratch* search.
 // Do not add evidence that the edge is blocked or modify native memory.
 const path=options[0].path,exclusions=new Set();
 for(let i=1;i<path.length&&exclusions.size<OBSERVED_ROUTE_MENU_RULES.maximumExcludedEdges;i++){
  const f=tileKey(path[i-1]),t=tileKey(path[i]);if(f===t)continue;const edge=`${f}>${t}`;if(exclusions.has(edge))continue;exclusions.add(edge);add(anchor,edge,'alternate-observed-edge');
 }
 return options.slice(0,OBSERVED_ROUTE_MENU_RULES.maximumOptions);
}
export function chooseResearchObservedRoute(npc,action,context){
 const s=live(npc);if(!s)return 0;const options=menu(npc,action);if(!options)return 0;
 const offer={epoch:npc.epoch,scene:npc.scene,at:npc.elapsed,position:point(npc.position),goal:context.goal,anchor:structuredClone(context.anchor),options};
 const i=s.choose(structuredClone(offer));
 if(!Number.isSafeInteger(i)||i<=0||i>=options.length)return 0;
 permits.set(action,{npc,slot:s,at:npc.elapsed,start:point(npc.position),target:point(action.target),option:structuredClone(options[i])});return i;
}
export function forwardResearchObservedRoute(npc,raw,normalized){
 const p=permits.get(raw);if(!p)return;permits.delete(raw);if(p.npc===npc&&p.slot===live(npc)&&normalized?.type==='move'&&same(normalized.target,p.target))permits.set(normalized,p);
}
export function takeResearchObservedRoute(npc,raw,request){
 const p=permits.get(raw);if(!p)return null;permits.delete(raw);
 if(p.npc!==npc||p.slot!==live(npc)||p.at!==npc.elapsed||!same(p.start,npc.position)||request?.type!=='move'||!same(request.target,p.target)||hasPendingRecoveryRoute(npc))return null;
 const options=menu(npc,request),x=options?.find(o=>same(o.recipe,p.option.recipe)&&same(o.path,p.option.path)&&same(o.observedPlan,p.option.observedPlan));
 return x?x.path.map(point):null;
}
