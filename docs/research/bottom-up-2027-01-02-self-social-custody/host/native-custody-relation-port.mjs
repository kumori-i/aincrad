// Native trusted adapter: the portable module receives only positive
// visible/proprioceptive frame pairs and one's own attested paid delta.
// Receipt motor names, exact inventory snapshots and result codes remain
// on the host. Peer outcome is never consumed by this port.
import {createOwnSocialCustodyRelation,observedCustodyChanges} from './own-social-custody-relation.mjs';
const key=x=>JSON.stringify(x),same=(a,b)=>key(a)===key(b),str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite;
const inv=x=>Array.isArray(x)&&x.every(str)&&new Set(x).size===x.length;
export function attestPhysicalDelta(scope,request,dispatch,completion,begin,end){
 const r=request?.row,d=dispatch?.row,c=completion?.row;
 if(!r||!d||!c||!begin||!end||r.kind!=='request'||d.kind!=='dispatch-return'||c.kind!=='completion'||!same(r.token,d.token)||!same(r.token,c.token)||r.token.actor!==scope.actor||r.token.session!==scope.session||r.token.epoch!==scope.epoch||c.link!=='exact-active-or-synchronous-request'||d.admitted!==true||d.threw!==false||d.synchronousCompletion!==false||d.result?.ok!==true||!(r.recordSequence<d.recordSequence&&d.recordSequence<c.recordSequence)||!str(c.request?.targetId)||!same(d.normalizedRequest,c.request)||!same(begin.action,c.request)||begin.phase!=='decision'||end.phase!=='completion'||begin.actor!==scope.actor||end.actor!==scope.actor||begin.epoch!==scope.epoch||end.epoch!==scope.epoch||begin.scene!==scope.scene||end.scene!==scope.scene||r.start.scene!==scope.scene||c.end.scene!==scope.scene||r.start.epoch!==scope.epoch||c.end.epoch!==scope.epoch||begin.t!==request.t||end.t!==completion.t||begin.at!==r.start.at||end.at!==c.end.at||!same(end.receipt?.token,c.token)||end.receipt.eventId!==c.eventId||!same(end.receipt.result,c.result)||!Number.isSafeInteger(c.eventId)||!finite(c.result?.durationSeconds)||c.result.durationSeconds<=0||c.result.durationSeconds>c.end.at-r.start.at+1e-8||!inv(begin.inventory)||!inv(end.inventory))return null;
 const target=c.request.targetId,delta=Number(end.inventory.includes(target))-Number(begin.inventory.includes(target));
 if(delta===1&&(c.result.ok!==true||c.result.materialId!==target||!same(end.inventory,[...begin.inventory,target])))return null;
 if(delta===-1&&(c.result.ok!==true||!same(end.inventory,begin.inventory.filter(x=>x!==target))))return null;
 return {...scope,kind:'own-paid-contact-delta',event:c.eventId,target,completion:completion.t,paid:c.result.durationSeconds,delta};
}
export function createNativeCustodyRelationPort(scope){
 const models=new Map(),pending=new Map(),paid=[],training=[],queries=[],excluded={},recent=[];let frameCount=0,previous=null,permit=null;
 const inc=k=>excluded[k]=(excluded[k]??0)+1;
 function model(scene){if(!models.has(scene)){const s={...scope,scene};models.set(scene,{s,m:createOwnSocialCustodyRelation(s,(_s,e)=>e===permit?e:null)});}return models.get(scene);}
 function capture(t,row,snapshots=[]){
  if(row.token?.actor!==scope.actor||row.token.session!==scope.session||row.token.epoch!==scope.epoch)return;
  const k=key(row.token);
  if(row.kind==='request'){
   const candidates=snapshots.filter(x=>x.t===t&&x.actor===scope.actor&&x.epoch===scope.epoch&&x.scene===row.start.scene&&x.at===row.start.at&&x.phase==='decision'&&str(x.action?.targetId));
   if(candidates.length!==1)return;
   const begin=candidates[0],interval={target:begin.action.targetId,scene:begin.scene,start:t,end:null};recent.push(interval);pending.set(k,{request:{t,row},begin,interval});return;
  }
  const g=pending.get(k);if(!g)return;
  if(row.kind==='censored'){pending.delete(k);g.interval.end=t;inc('censored');return;}
  if(row.kind==='dispatch-return'){
   g.dispatch={t,row};
   if(row.admitted!==true||row.threw){pending.delete(k);g.interval.end=t;inc('no-paid-admission');return;}
  }else if(row.kind==='completion'){
   g.completion={t,row};g.interval.end=t;
   const ss=snapshots.filter(x=>x.t===t&&x.actor===scope.actor&&x.phase==='completion'&&same(x.receipt?.token,row.token)&&x.receipt.eventId===row.eventId);
   if(ss.length!==1){pending.delete(k);inc('unlinked-own-completion');return;}
   g.end=ss[0];
  }else return;
  if(!g.dispatch||!g.completion)return;
  pending.delete(k);
  const s={...scope,scene:g.begin.scene},receipt=attestPhysicalDelta(s,g.request,g.dispatch,g.completion,g.begin,g.end);
  if(!receipt){inc('unverified-own-paid-delta');return;}
  paid.push({receipt,audit:{token:row.token,requestRecord:g.request.row.recordSequence,dispatchRecord:g.dispatch.row.recordSequence,completionRecord:g.completion.row.recordSequence}});
 }
 function frame(f){
  if(f.actor!==scope.actor||f.epoch!==scope.epoch)return;
  frameCount++;
  const {s,m}=model(f.scene),before=previous;
  if(before&&before.scene===f.scene&&before.t+15===f.t){
   for(const q of observedCustodyChanges(s,before,f,'peer')){
    if(recent.some(x=>x.target===q.target&&x.scene===q.scene&&x.start<=q.end&&(x.end===null||x.end>q.begin))){inc('own-attempt-overlap');continue;}
    const predicted=m.forecast(before,f,'peer',q.target);
    queries.push({...predicted,trainingEvents:m.inspect().filter(x=>x.end<q.begin&&x.target!==q.target).map(x=>x.event)});
   }
  }
  for(let i=0;i<paid.length;){
   const x=paid[i],r=x.receipt;if(r.completion>f.t){i++;continue;}paid.splice(i,1);
   if(!before||before.scene!==f.scene||r.scene!==f.scene||before.t>=r.completion||before.t+15!==f.t){inc('own-positive-frame-window-missing');continue;}
   permit=r;let z;try{z=m.remember(before,f,r.target,r);}finally{permit=null;}
   if(z.record)training.push({...z,audit:x.audit});else inc(z.reason);
  }
  previous=f;
  while(recent.length&&recent[0].end!==null&&recent[0].end<f.t-30)recent.shift();
 }
 return Object.freeze({frame,capture,finish:()=>({scope,frameCount,training,queries,excluded}),close(){for(const x of models.values())x.m.close();models.clear();pending.clear();paid.length=0;recent.length=0;}});
}
