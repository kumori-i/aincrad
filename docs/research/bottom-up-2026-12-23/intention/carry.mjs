import {probeOptionalApproach} from './source/src/discovery.js';
import {bodySignals} from './source/src/interoception.js';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function carryExperiment(mode,observe,{actorId='mira',probe=probeOptionalApproach,signals=bodySignals}={}){
 const events=[];let slot=null,actor=null,closed=false;
 const report=(tick,kind,detail={})=>events.push({tick,kind,...structuredClone(detail)});
 function clear(tick,why){report(tick,'closed',{why,id:slot?.origin.objectId});slot=null;closed=true;}
 function chosen(n,x,origin,tick){
  if(n.id!==actorId||closed)return;
  if(!slot&&origin?.kind==='visible-object-approach'&&x.action.type==='move'){
   slot={origin:{...origin,position:{...origin.position}},start:{...n.position},action:structuredClone(x.action),tick,scene:n.scene,epoch:n.epoch,mem:n.memory,discovery:n.discovery,phase:'selected',token:null};actor=n;
   report(tick,'initiated',{origin,action:x.action});return;
  }
  // If a higher-priority/native chooser decision happened before the optional
  // retention opportunity, stop rather than overriding it on a later turn.
  if(slot)clear(tick,'intervening decision');
 }
 function receipt(n,row,tick){
  if(n!==actor||!slot||closed)return;
  if(n.scene!==slot.scene||n.epoch!==slot.epoch||n.memory!==slot.mem||n.discovery!==slot.discovery){clear(tick,'identity changed');return;}
  if(row.kind==='dispatch-return'){
   if(slot.phase==='selected'&&eq(row.normalizedRequest,slot.action)&&row.admitted&&row.token?.actor===n.id&&row.token?.epoch===n.epoch&&row.result?.ok===true&&!row.threw){
    slot.token=structuredClone(row.token); slot.phase='moving'; report(tick,'admitted',{token:row.token});return;
   }
   if(slot.phase==='ready'||slot.phase==='moving'){clear(tick,'intervening dispatch');return;}
   if(slot.phase==='selected'){clear(tick,'initial action not admitted');return;}
  }
  if(row.kind==='completion'&&slot.phase==='moving'){
   if(!eq(row.token,slot.token)||!eq(row.request,slot.action)||row.end?.scene!==slot.scene||row.end?.epoch!==slot.epoch){clear(tick,'completion identity mismatch');return;}
   if(!row.end?.position||!Number.isFinite(n.elapsed)||!Number.isFinite(row.end.position.x)||!Number.isFinite(row.end.position.y)){clear(tick,'invalid completion observation');return;}
   const left=d(row.end.position,slot.origin.position), progress=d(slot.start,slot.origin.position)-left;
   if(row.result?.ok!==true||row.result.code!=='ARRIVED'||!(row.result.durationSeconds>0)||!(row.result.distance>0)||left<=DISCOVERY_RULES.reach||progress<=20){clear(tick,'not a positive partial arrival');return;}
   slot.phase='ready';slot.arrived=n.elapsed;report(tick,'partial arrival',{id:slot.origin.objectId,left,progress,token:row.token});
  }
 }
 function optional(n,cs,tick){
  if(n!==actor||!slot||slot.phase!=='ready'||closed)return;
  const id=slot.origin.objectId,b=signals(n);
  if(n.scene!==slot.scene||n.epoch!==slot.epoch||n.memory!==slot.mem||n.discovery!==slot.discovery||!Number.isFinite(n.elapsed)||n.elapsed-slot.arrived>8||n.elapsed<slot.arrived||
   b.overall==='urgent'||['thirsty','parched','desperate thirst','dry mouth'].includes(b.thirst)||['ravenous','faint with hunger'].includes(b.hunger)||b.energy==='depleted'||b.pain==='severe'){
   clear(tick,'identity/time/body veto');return;
  }
  const target=observe(n).objects.find(o=>o.id===id&&o.scene===n.scene&&o.motion==='still');
  if(!target||d(target.position,slot.origin.position)>1||d(n.position,target.position)<=DISCOVERY_RULES.reach){clear(tick,'target stale/moving/reached');return;}
  const c=probe(n,id);
  report(tick,'probe',{id,mode,c,from:n.position,observed:target,menuSize:cs.length});
  if(!c){clear(tick,'no native closing route');return;}
  if(mode==='offer'){cs.push(c);clear(tick,'offer only; no continuation priority');return;}
  if(mode!=='retain'){clear(tick,'no retention branch');return;}
  const index=cs.length;cs.push(c);
  clear(tick,'one continuation offered and selected');
  return index;
 }
 return {events,chosen,receipt,optional};
}
