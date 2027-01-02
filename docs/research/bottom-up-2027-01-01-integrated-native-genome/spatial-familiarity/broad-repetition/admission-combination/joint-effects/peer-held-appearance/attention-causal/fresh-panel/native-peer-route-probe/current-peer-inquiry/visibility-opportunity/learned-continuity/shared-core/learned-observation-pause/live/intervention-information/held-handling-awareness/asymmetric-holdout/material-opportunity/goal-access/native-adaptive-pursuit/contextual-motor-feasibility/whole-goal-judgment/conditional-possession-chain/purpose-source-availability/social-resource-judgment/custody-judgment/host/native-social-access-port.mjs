// The sensor supplies only the observer's local positive scene/peer-object
// identities. The motor port supplies ONLY the actor's own paid/no-work
// result. Actual rejection code and peer's private action are audit-only.
import {createOwnSocialAccessExpectation} from './own-social-access-expectation.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=x=>JSON.stringify(x),contact=new Set(['inspect_object','strike','pull','grasp','catch']);
export function createNativeSocialAccessPort(scope){
 const models=new Map(),pending=new Map(),observations=[],attempts=[],results=[],excluded={};let permit=null;
 const inc=k=>excluded[k]=(excluded[k]??0)+1;
 function model(scene){if(!models.has(scene)){const s={...scope,scene};models.set(scene,{s,m:createOwnSocialAccessExpectation(s,(_s,x)=>x===permit?x:null)});}return models.get(scene);}
 function frame(f,p){
  if(f.actor!==scope.actor||f.epoch!==scope.epoch||p.actor!==f.actor||p.epoch!==f.epoch||p.scene!==f.scene||p.t!==f.t)return false;
  const ids=[...new Set((f.objectIds??f.objects.map(x=>x.id)))],peerIds=[];
  if(f.awake&&f.peer?.id){for(const g of f.grips??[])if(g.visibility==='occupied'&&g.body?.id)peerIds.push(g.body.id);if(p.peer?.visibility==='handling'&&p.peer.item?.id)peerIds.push(p.peer.item.id);}
  const {s,m}=model(f.scene),x={...s,t:f.t,awake:f.awake,position:f.position,sceneIds:f.awake?ids:[],peerIds:[...new Set(peerIds)],peer:f.peer?.id??null};
  if(!m.observe(x))return false;
  // Only retain frames which supplied actual positive identity evidence;
  // raw sensory stream (incl all empty/unknown frames) remains in replay.
  observations.push({t:x.t,scene:x.scene,awake:x.awake,sceneCount:x.sceneIds.length,peerIds:x.peerIds});
  return true;
 }
 function capture(t,row,decisions=[]){
  if(row.token?.actor!==scope.actor||row.token.session!==scope.session||row.token.epoch!==scope.epoch)return;
  const k=key(row.token);
  if(row.kind==='request'){
   const ds=decisions.filter(d=>d.t===t&&d.actor===scope.actor&&d.epoch===scope.epoch&&d.at===row.start.at&&contact.has(d.action?.type)&&typeof d.action.targetId==='string');
   if(ds.length!==1||row.start.epoch!==scope.epoch)return;
   const d=ds[0],{s,m}=model(row.start.scene);
   const b=m.begin({...s,sequence:row.token.sequence,t,target:d.action.targetId,motor:d.action.type,position:row.start.position});if(!b)return;
   pending.set(k,{t,b,request:row,decision:d,model:m,s});attempts.push(b);
   return;
  }
  const z=pending.get(k);if(!z)return;const {b,request:r,s,m:unused}=z;const m=z.model;
  if(row.kind==='censored'){pending.delete(k);m.abandon(b.sequence);inc('censored');return;}
  if(row.kind==='dispatch-return'){z.dispatch=row;}
  else if(row.kind==='completion'){z.completion=row;}
  else return;
  const d=z.dispatch,c=z.completion;
  if(!d)return;
  if(d.threw||d.admitted===false&&d.synchronousCompletion!==true){pending.delete(k);m.abandon(b.sequence);inc('unverified-dispatch');return;}
  if(!c)return;
  pending.delete(k);
  const exact=c.link==='exact-active-or-synchronous-request'&&same(c.request,z.decision.action)&&c.end?.epoch===scope.epoch&&c.end.scene===s.scene&&Number.isSafeInteger(c.eventId)&&r.recordSequence<d.recordSequence&&r.recordSequence<c.recordSequence;
  const paid=c.result?.durationSeconds??0;
  const refused=exact&&d.admitted===false&&d.synchronousCompletion===true&&d.result?.ok===false&&c.result?.ok===false&&d.result.eventId===c.eventId&&c.recordSequence<d.recordSequence&&paid===0&&t===z.t&&c.end.at===r.start.at&&same(c.end.position,r.start.position);
  const worked=exact&&d.admitted===true&&d.synchronousCompletion===false&&d.result?.ok===true&&same(d.normalizedRequest,c.request)&&d.recordSequence<c.recordSequence&&Number.isFinite(paid)&&paid>0&&paid<=c.end.at-r.start.at+1e-8&&t>z.t;
  if(!refused&&!worked){m.abandon(b.sequence);inc('unverified-own-result');return;}
  const rec={...s,sequence:b.sequence,event:c.eventId,target:b.target,motor:b.motor,start:b.t,end:t,paid,refused:!!refused};
  permit=rec;let accepted;try{accepted=m.finish(rec);}finally{permit=null;}
  if(accepted)results.push({...accepted,audit:{code:c.result.code,event:c.eventId,token:c.token,requestRecord:r.recordSequence,dispatchRecord:d.recordSequence,completionRecord:c.recordSequence}});
  else inc('rejected-own-record');
 }
 function read(scene,q){return model(scene).m.query({...scope,scene,...q});}
 return Object.freeze({frame,capture,read,finish:()=>({scope,observations,attempts,results,excluded}),close(){for(const x of models.values())x.m.close();models.clear();pending.clear();}});
}
