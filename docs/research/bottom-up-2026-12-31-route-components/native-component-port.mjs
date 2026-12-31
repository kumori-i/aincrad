import {attestRoute} from './native-route-port.mjs';
import {components} from './route-component-memory.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function attestComponents(actor,{begin,dispatch,completion,plan,event}){
 const base=attestRoute(actor,{begin,dispatch,completion});
 if(!base||!plan||!event||event.id!==completion.eventId||event.type!=='action'||event.at!==completion.end.at||
 plan.actor!==actor||plan.epoch!==base.epoch||plan.scene!==base.scene||plan.at!==base.startedAt||!same(plan.position,base.origin)||!same(plan.request,completion.request)||plan.index!==0||
 !Array.isArray(plan.path)||plan.path.length!==dispatch.route.length||plan.path.length!==completion.route.length||!same(plan.path.at(-1),base.target)||!same(event.details.action,completion.request)||!same(event.details.startPosition,base.origin)||!same(event.details.position,completion.end.position)||event.details.scene!==base.scene||event.details.result.code!==completion.result.code||event.details.result.durationSeconds!==completion.result.durationSeconds)return null;
 const path=components(base.origin,plan.path);if(!path)return null;const index=completion.route.index;
 if(base.effect==='blocked'&&(!Number.isInteger(index)||index<0||index>=plan.path.length||!same(event.details.result.blockedTarget,plan.path[index])))return null;
 const certified=path.flatMap(c=>c.index<index?[{...c,effect:'passed'}]:base.effect==='blocked'&&c.index===index?[{...c,effect:'blocked'}]:[]);
 if(!certified.length||base.effect==='blocked'&&!certified.some(c=>c.effect==='blocked'))return null;
 return {...base,components:certified};
}
