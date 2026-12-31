import {createAgencyDisplacement} from './agency-displacement.mjs';
const move=new Set(['move','swim','climb']),valid=s=>s&&typeof s.actor==='string'&&typeof s.session==='string'&&Number.isSafeInteger(s.epoch);
const key=t=>JSON.stringify(t);
export function createNativeAgencyPort(scope){
 if(!valid(scope))throw TypeError('Missing native scope');
 let closed=false,model=null,scene=null,active=new Set(),intent=false,lastFrame=-1,stats={commands:0,frames:0,scopeRejected:0,onsets:0};
 function decision(d){
  if(closed||d?.actor!==scope.actor||d.epoch!==scope.epoch){stats.scopeRejected++;return false;}
  if(move.has(d.action?.type)){intent=true;stats.commands++;}return true;
 }
 function capture(x){
  const t=x?.row?.token;if(closed||x?.actorId!==scope.actor||t?.actor!==scope.actor||t.session!==scope.session||t.epoch!==scope.epoch){stats.scopeRejected++;return false;}
  const r=x.row,k=key(t);
  if(r.kind==='dispatch-return'&&move.has(r.normalizedRequest?.type)){intent=true;if(r.admitted&&!r.threw)active.add(k);}
  if(['completion','censored'].includes(r.kind)&&active.has(k)){intent=true;active.delete(k);}
  return true;
 }
 function frame(f){
  if(closed||f?.actor!==scope.actor||f.epoch!==scope.epoch||!Number.isSafeInteger(f.t)||f.t<=lastFrame||typeof f.scene!=='string'){stats.scopeRejected++;return {reason:'scope-or-frame-rejected'};}
  if(f.scene!==scene){if(model)model.close();model=createAgencyDisplacement(scope.actor,scope.epoch,f.scene);scene=f.scene;}
  lastFrame=f.t;const z=model.ingest({actor:scope.actor,epoch:scope.epoch,scene:f.scene,t:f.t,position:{...f.position},awake:f.awake,locomotorIntent:intent||active.size>0});intent=active.size>0;stats.frames++;
  if(z.reason==='unexpected-displacement')stats.onsets++;
  return {...z,session:scope.session};
 }
 return Object.freeze({decision,capture,frame,inspect:()=>closed?[]:model?.inspect()??[],stats:()=>({...stats,active:active.size}),close(){if(closed)return;model?.close();model=null;active.clear();intent=false;closed=true;}});
}
