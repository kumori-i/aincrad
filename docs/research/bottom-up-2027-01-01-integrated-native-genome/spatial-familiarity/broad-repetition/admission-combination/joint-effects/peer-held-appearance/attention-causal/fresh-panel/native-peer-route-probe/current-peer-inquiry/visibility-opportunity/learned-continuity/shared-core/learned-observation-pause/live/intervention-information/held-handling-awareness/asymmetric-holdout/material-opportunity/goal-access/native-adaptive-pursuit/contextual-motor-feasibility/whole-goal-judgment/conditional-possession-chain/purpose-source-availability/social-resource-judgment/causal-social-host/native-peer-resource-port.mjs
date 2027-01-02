// Research host bridge. Own physical capture is private and attested;
// observer side receives only the same visible geometry/positive sightings.
// This port has no action-authority endpoint.
import {createPrivatePeerResourceJudgment,forecastOwnResourceFromPrivatePrefix} from './private-peer-resource-judgment.mjs';
import {selectOwnResourceExpert} from './own-resource-expert-arbitration.mjs';
const key=x=>JSON.stringify(x),same=(a,b)=>key(a)===key(b),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),look=x=>x?.appearance&&key(['shape','color','texture'].map(k=>x.appearance[k]));
const visible=(f,p,id)=>f.objects.some(o=>o.id===id)||f.grips?.some(g=>g.body?.id===id)||p.peer?.item?.id===id;
export function createNativePeerResourcePort(scope){
 const ownFrames=new Map(),pending=new Map(),privateHistory=new Map(),peerHistory=new Map(),activeBeliefs=new Map(),models=new Map(),training=[],queries=[],sights=[],calibrations=[],calibratedQueries=[],excluded={};
 let prev=null,segment=null,after=null;
 const increment=k=>excluded[k]=(excluded[k]??0)+1;
 function model(scene){
  if(!models.has(scene)){const s={...scope,scene};let permit=null;const m=createPrivatePeerResourceJudgment(s,{attestOwn:(_s,r)=>r===permit?r:null,attestSight:(_s,r)=>r===permit?r:null});models.set(scene,{s,m,calibrations:[],with(r,f){permit=r;try{return f();}finally{permit=null;}}});}return models.get(scene);
 }
 const cont=(x,y,peer)=>x&&y&&x.f.t+15===y.f.t&&x.f.scene===y.f.scene&&x.f.epoch===y.f.epoch&&x.f.awake&&y.f.awake&&x.f.peer?.id===peer&&y.f.peer?.id===peer;
 const pose=(q,kind,subject)=>({actor:q.f.actor,scene:q.f.scene,epoch:q.f.epoch,subject,t:q.f.t,...q.p[kind]});
 const still=x=>x?.p.peer?.visibility==='still',clear=(x,id)=>x?.f.grips?.length&&x.f.grips.every(g=>g.visibility!=='unknown')&&!visible(x.f,x.p,id);
 function frame(f,p){
  if(f.actor!==scope.actor||f.epoch!==scope.epoch||p.actor!==f.actor||p.epoch!==f.epoch||p.scene!==f.scene||p.t!==f.t)return;
  const q={f,p};ownFrames.set(f.t,q);while(ownFrames.size>512)ownFrames.delete(ownFrames.keys().next().value);
  // Direct identity reappearance is positive evidence, not a guessed label.
  for(const [k,b] of activeBeliefs)if(f.t>b.end&&f.scene===b.scene&&f.epoch===b.epoch&&f.awake&&visible(f,p,b.target)){
   const a=model(f.scene),r={...a.s,kind:'own-positive-identity-sight',target:b.target,t:f.t},z=a.with(r,()=>a.m.sight(r));
   sights.push({target:b.target,queryEnd:b.end,t:f.t,result:z.reason});activeBeliefs.delete(k);
  }
  if(after){
   const {seg,a,history}=after,first=seg.frames[0],last=seg.frames.at(-1);
   if(cont(a,q,seg.peer)&&still(q)&&clear(a,seg.target)&&clear(q,seg.target)&&dist(first.f.position,q.f.position)<=8&&dist(first.f.peer.position,q.f.peer.position)<=12){
    const m=model(f.scene),before={actor:seg.before.f.actor,epoch:seg.before.f.epoch,scene:seg.before.f.scene,t:seg.before.f.t,peer:seg.peer,visibility:'still'},end=[a,q].map(x=>({actor:x.f.actor,epoch:x.f.epoch,scene:x.f.scene,t:x.f.t,peer:seg.peer,visibility:'still',itemVisible:false,unknownSlot:false})),obs={...m.s,peer:seg.peer,target:seg.target,history,frames:seg.frames.map(x=>pose(x,'peer',seg.peer)),before,after:end};
    const z=m.m.observe(obs);if(z.record){const r={...z.record,epoch:f.epoch,scene:f.scene,history,observed:{frames:obs.frames,before,after:end},trainedEvents:m.m.inspect().records.filter(x=>x.end<first.f.t&&x.target!==seg.target).map(x=>x.event)};queries.push(r);const selected=selectOwnResourceExpert(m.s,{...m.s,target:r.target,start:r.start,prediction:r.prediction},m.calibrations);calibratedQueries.push({actor:scope.actor,scene:f.scene,epoch:f.epoch,target:r.target,start:r.start,end:r.end,selected});activeBeliefs.set(key([f.scene,seg.target]),{...r,selection:selected});}else increment(z.reason);
   }
   after=null;
  }
  const v=p.peer,handling=v?.visibility==='handling'&&v.item?.id&&f.peer?.id;
  if(segment){
   const seg=segment,last=seg.frames.at(-1),first=seg.frames[0],continuous=handling&&cont(last,q,seg.peer)&&v.item.id===seg.target&&look(v.item)===look(first.p.peer.item);
   if(continuous){seg.frames.push(q);prev=q;return;}
   if(seg.frames.length>=4&&cont(seg.before,first,seg.peer)&&still(seg.before)&&cont(last,q,seg.peer)&&still(q)&&seg.frames.every(x=>x.f.awake)){
    const k=key([f.epoch,f.scene,seg.peer,seg.target]),h=peerHistory.get(k)??0;peerHistory.set(k,Math.min(h+1,128));after={seg,a:q,history:h};
   }
   segment=null;
  }
  if(handling)segment={peer:f.peer.id,target:v.item.id,before:prev,frames:[q]};
  prev=q;
 }
 function capture(t,row,ownFinish){
  if(row.token?.actor!==scope.actor||row.token.session!==scope.session||row.token.epoch!==scope.epoch)return;
  const k=key(row.token);
  if(row.kind==='request'){pending.set(k,{start:t,begin:row});return;}
  const x=pending.get(k);if(!x)return;
  if(row.kind==='dispatch-return'){if(row.admitted&&!row.threw)x.dispatch=row;else pending.delete(k);return;}
  if(row.kind==='censored'){pending.delete(k);return;}
  if(row.kind!=='completion')return;pending.delete(k);
  const b=x.begin,r=row,d=x.dispatch,target=r.request?.targetId;
  if(!d||r.link!=='exact-active-or-synchronous-request'||!same(d.normalizedRequest,r.request)||!target||!Number.isFinite(r.result?.durationSeconds)||r.result.durationSeconds<=0||r.result.durationSeconds>r.end.at-b.start.at+1e-8||b.start.scene!==r.end.scene||b.start.epoch!==scope.epoch||r.end.epoch!==scope.epoch||!(b.recordSequence<d.recordSequence&&d.recordSequence<r.recordSequence))return;
  const depleted=r.request.type==='sample'&&r.result.finishedMaterial===true&&r.result.ok===true;
  if(depleted&&(!ownFinish||ownFinish.actor!==scope.actor||ownFinish.session!==scope.session||ownFinish.epoch!==scope.epoch||ownFinish.scene!==r.end.scene||ownFinish.kind!=='own-completed-consumption'||ownFinish.event!==r.eventId||ownFinish.target!==target||ownFinish.ingestion!==r.result.ingestionId||ownFinish.at!==r.end.at||ownFinish.paid!==r.result.durationSeconds)){increment('missing-own-final-witness');return;}
  const frames=[];
  for(let i=Math.floor(x.start/15)*15+15;i<t;i+=15){
   const q=ownFrames.get(i);
   if(!q||!q.f.awake||q.f.scene!==r.end.scene||q.p.own?.visibility!=='handling'||q.p.own.item?.id!==target){increment('own-no-complete-paid-gesture');return;}
   frames.push(pose(q,'own',scope.actor));
  }
  if(frames.length<4||frames[0].t-x.start>15||t-frames.at(-1).t>15){increment('own-no-complete-paid-gesture');return;}
  const hkey=key([r.end.scene,scope.epoch,target]),history=privateHistory.get(hkey)??0;privateHistory.set(hkey,Math.min(history+1,128));
  const m=model(r.end.scene),q={...m.s,kind:'own-paid-held-effect',target,start:x.start,end:t,event:r.eventId,paid:r.result.durationSeconds,depleted,heldBefore:true};
  const previous=m.m.inspect().records;
  const z=m.with(q,()=>m.m.remember({frames,history},q));
  if(z.record){
   training.push(z.record);
   const p=forecastOwnResourceFromPrivatePrefix(m.s,previous,z.record);
   if(p.reason==='own-prefix-forecast'){
    const row={...m.s,event:z.record.event,target:z.record.target,start:z.record.start,end:z.record.end,paid:z.record.paid,kind:'own-paid-resource-calibration',depleted:z.record.depleted,prediction:p.prediction,ownEvents:p.earlier};
    m.calibrations.push(row);if(m.calibrations.length>128)m.calibrations.shift();calibrations.push(row);
   }
  }else increment(z.reason);
 }
 function read(scene,target,tick){
  const b=activeBeliefs.get(key([scene,target]));if(!b||b.end>=tick)return null;
  return {...scope,scene,target,end:b.end,authority:false,uncertain:true,reopened:false,selection:structuredClone(b.selection)};
 }
 return Object.freeze({frame,capture,read,finish:()=>({scope,training:structuredClone(training),queries:structuredClone(queries),sights:structuredClone(sights),calibrations:structuredClone(calibrations),calibratedQueries:structuredClone(calibratedQueries),excluded:structuredClone(excluded)}),close(){for(const a of models.values())a.m.close();models.clear();pending.clear();ownFrames.clear();}});
}
