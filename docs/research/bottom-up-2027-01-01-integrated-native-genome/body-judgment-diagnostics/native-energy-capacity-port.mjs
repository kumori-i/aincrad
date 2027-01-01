// Native adapter reconstructs only own actually selected optional menus and
// paid receipt chains, then independent next own occupancy observation. No
// world store or peer private record is provided to the genome.
import {createOwnReadinessMemory} from './own-readiness.mjs';import {createOwnStateTransitionMemory} from './own-state-transition.mjs';import {ownMenuBatch,readinessCue} from './native-readiness-port.mjs';import {needCapacityContext,deriveNeedCapacityPreparation} from './capacity-preparation.mjs';
import {energyCapacityContext} from './energy-capacity-context.mjs';
import {DISCOVERY_RULES as R} from './source/src/discovery-config.js';
const key=x=>JSON.stringify(x),same=(a,b)=>key(a)===key(b);
export function nativeEnergyCapacityOpportunity(scope,m,body,lifecycle,history,menus,decisions,rows){
 const actor=scope.actor,ownRows=rows.filter(x=>x.actorId===actor&&x.t<m.t&&x.row.token?.actor===actor&&x.row.token.session===scope.session&&x.row.token.epoch===scope.epoch),seen=new Set(ownRows.filter(x=>x.row.kind==='completion'&&x.row.request?.type==='inspect_object'&&x.row.result?.ok&&x.row.result.code==='OBJECT_OBSERVED'&&x.row.result.durationSeconds>0&&x.row.end.scene===scope.scene).map(x=>x.row.request.targetId));
 const context=energyCapacityContext(scope,m,body,lifecycle,history,seen,R.capacity);if(context.reason!=='context')return context;
 const ownMenus=menus.filter(x=>x.t<m.t&&x.view.actor===actor&&x.view.epoch===scope.epoch&&x.view.scene===scope.scene&&x.actualMatch===true&&x.need==='understanding'),ownDecisions=decisions.filter(x=>x.actor===actor&&x.epoch===scope.epoch&&x.t<m.t),byMenu=new Map([...ownMenus,m].map(x=>[x.t,x])),byToken=new Map();
 const readiness=createOwnReadinessMemory(scope,(a,x)=>a===actor?ownMenuBatch(scope,x,R.reach):null),transition=createOwnStateTransitionMemory(scope,(a,x)=>a===actor?x:null);
 for(const menu of ownMenus)if(ownMenuBatch(scope,menu,R.reach))readiness.receive(menu);
 for(const x of ownRows){const k=key(x.row.token);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(x);}
 const learned=[];for(const xs of byToken.values()){
  const req=xs.find(x=>x.row.kind==='request'),dispatch=xs.find(x=>x.row.kind==='dispatch-return'),end=xs.find(x=>x.row.kind==='completion');if(!req||!dispatch||!end||xs.length!==3)continue;
  const action=end.row.request,motor=action?.type,paid=end.row.result?.durationSeconds;if(!action?.targetId||!Object.hasOwn(R.durations,motor)||dispatch.row.threw||!dispatch.row.admitted||typeof end.row.result?.ok!=='boolean'||!(paid>0)||paid>R.durations[motor]+1e-8||paid+1e-8<R.durations[motor]*R.minimumCostMultiplier)continue;
  const begin=byMenu.get(req.t),next=ownDecisions.find(x=>x.t>end.t)??{t:m.t},after=byMenu.get(next.t);if(!begin||!after||after.t>=m.t||end.row.end.at+10<after.at||after.at<=end.row.end.at)continue;
  if(!same(begin.actual,action)||!same(dispatch.row.normalizedRequest,action)||req.row.start.scene!==scope.scene||end.row.end.scene!==scope.scene||!same(req.row.start.position,begin.view.position)||req.row.start.at!==begin.at||!(req.t<=dispatch.t&&dispatch.t<end.t&&end.t<after.t)||end.row.end.at-req.row.start.at+1e-8<paid)continue;
  if(ownDecisions.some(x=>x.t>req.t&&x.t<after.t)||ownRows.some(x=>x.row.kind==='request'&&x.t>req.t&&x.t<after.t))continue;
  const o=begin.view.objects.find(x=>x.id===action.targetId);if(!o?.appearance)continue;
  const pre=begin.view.inventory,post=after.view.inventory;if(new Set(pre).size!==pre.length||new Set(post).size!==post.length)continue;
  learned.push({...scope,target:action.targetId,cue:readinessCue(o),motor,before:pre.length,after:post.length,t:req.t,completed:end.t,observed:after.t,event:end.row.eventId,paid});
 }
 for(const x of learned.sort((a,b)=>a.observed-b.observed))transition.receive(x);
 try{const p=deriveNeedCapacityPreparation(scope,m,context,readiness,transition);return p.reason==='eligible'?{...p,need:'energy'}:p;}finally{readiness.close();transition.close();}
}
