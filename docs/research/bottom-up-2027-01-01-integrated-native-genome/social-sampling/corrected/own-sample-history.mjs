// Record *all* earlier own native sampling decisions. Native request rows
// deliberately do not expose raw request; canonical normalized request is
// in dispatch-return, linked by exact local token. Missing proof/cue vetoes.
import {cue} from './peer-cue.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function ownSampleHistory(scope,t,{rows,menus,contacts,decisions}){
 const lookup=new Map();
 function note(tt,o){const k=cue(o);if(!o?.id||!k||tt>=t)return;const arr=lookup.get(o.id)??[];arr.push({t:tt,cue:k});lookup.set(o.id,arr);}
 for(const m of menus.filter(m=>m.view.actor===scope.actor&&m.view.epoch===scope.epoch&&m.view.scene===scope.scene&&m.t<t))for(const o of m.view.objects)note(m.t,o);
 for(const c of contacts.filter(c=>c.actorId===scope.actor&&c.start.epoch===scope.epoch&&c.start.scene===scope.scene&&c.completion.token.session===scope.session&&c.endTick<t)){
  for(const o of c.start.objects)note(c.t,o);
  const p=classifyTypedOutcome(c.actorId,c);if(p.ok){note(c.endTick,p.evidence.sourceAfter);note(c.endTick,p.evidence.successor);}
 }
 for(const xs of lookup.values())xs.sort((a,b)=>a.t-b.t);
 const out=[];
 for(const d of decisions.filter(x=>x.actor===scope.actor&&x.epoch===scope.epoch&&x.t<t&&x.action?.type==='sample')){
  const reqs=rows.filter(x=>x.actorId===scope.actor&&x.t===d.t&&x.row.kind==='request'&&x.row.token.epoch===scope.epoch);
  const req=reqs.length===1?reqs[0].row:null;
  if(req&&req.token.session!==scope.session)continue;
  if(req&&req.start.scene!==scope.scene)continue;
  const dispatch=req?rows.filter(x=>x.actorId===scope.actor&&x.t===d.t&&x.row.kind==='dispatch-return'&&same(x.row.token,req.token)):[],canonical=dispatch.length===1&&same(dispatch[0].row.normalizedRequest,d.action);
  const target=d.action.targetId;
  out.push({actor:scope.actor,session:scope.session,epoch:scope.epoch,scene:scope.scene,t:d.t,target,cue:canonical?lookup.get(target)?.findLast(z=>z.t<=d.t)?.cue??null:null});
 }
 return out;
}
