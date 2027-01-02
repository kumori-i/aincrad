import fs from 'node:fs';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import {createPrivatePeerResourceJudgment as create} from './private-peer-resource-judgment.frozen.mjs';
const [output,...files]=process.argv.slice(2),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),key=x=>JSON.stringify(x),nil=(o,k)=>o[k]=(o[k]??0)+1,look=x=>x?.appearance&&key(['shape','color','texture'].map(k=>x.appearance[k]));
const modelKeys=['neutral','marginal','pose','appearance','history','extent'];
function visible(f,p,id){return f.objectIds.includes(id)||f.grips?.some(g=>g.body?.id===id)||p?.peer?.item?.id===id;}
function intervals(frames,poses,kind){
 const out=[],counts={},history=new Map();
 for(let i=0;i<frames.length;){
  const f=frames[i],p=poses.get(f.t)?.[kind];if(p?.visibility!=='handling'||!p.item?.id){i++;continue;}
  const id=p.item.id,peer=kind==='peer'?f.peer?.id:f.actor,scopeKey=key([f.epoch,f.scene,peer,id]),start=i,startFrame=f;
  if(!peer){nil(counts,'no-visible-identity');i++;continue;}
  while(++i<frames.length){const q=frames[i],v=poses.get(q.t)?.[kind],prev=frames[i-1];if(q.t-prev.t!==15||q.scene!==f.scene||q.epoch!==f.epoch||(kind==='peer'&&q.peer?.id!==peer)||v?.visibility!=='handling'||v.item?.id!==id||look(v.item)!==look(p.item))break;}
  const end=i-1,fs=frames.slice(start,i),b=frames[start-1],a=frames[i],e=frames[i+1],shape=fs.map(q=>({actor:q.actor,scene:q.scene,epoch:q.epoch,subject:peer,t:q.t,...poses.get(q.t)[kind]})),prev=history.get(scopeKey)??0;
  const contiguous=(x,y)=>x&&y&&x.t+15===y.t&&x.scene===y.scene&&x.epoch===y.epoch&&x.awake&&y.awake&&(kind==='own'||x.peer?.id===peer&&y.peer?.id===peer);
  if(shape.length<4){nil(counts,'short-gesture');continue;}
  if(!contiguous(b,f)||!contiguous(fs.at(-1),a)||poses.get(b.t)?.[kind]?.visibility!=='still'||poses.get(a.t)?.[kind]?.visibility!=='still'){nil(counts,'unknown-boundary');continue;}
  if(!fs.every(q=>q.awake&&q.epoch===f.epoch&&q.scene===f.scene&&q.t>=f.t&&q.t<=fs.at(-1).t)){nil(counts,'unknown-continuity');continue;}
  history.set(scopeKey,Math.min(prev+1,128));
  const event={actor:f.actor,peer,epoch:f.epoch,scene:f.scene,target:id,history:prev,frames:shape,before:{actor:b.actor,epoch:b.epoch,scene:b.scene,t:b.t,peer,visibility:'still'},start:f.t,finish:fs.at(-1).t,firstAfter:a.t,after:[]};
  if(kind==='peer'){
   if(!contiguous(a,e)||poses.get(e.t)?.peer?.visibility!=='still'||![a,e].every(q=>q.grips?.length&&q.grips.every(g=>g.visibility!=='unknown'&&!visible(q,poses.get(q.t),id)))){nil(counts,'visible-item-or-unknown-after');continue;}
   if(dist(startFrame.position,e.position)>8||dist(startFrame.peer.position,e.peer.position)>12){nil(counts,'moving-observer-or-peer');continue;}
   event.after=[a,e].map(q=>({actor:q.actor,epoch:q.epoch,scene:q.scene,t:q.t,peer,visibility:'still',itemVisible:false,unknownSlot:false}));
   event.queryTick=e.t;
  }
  out.push(event);
 }
 return {events:out,counts};
}
function completeReceipts(d){
 const pending=new Map(),out=[],finished=new Map(d.availabilityEvents.filter(x=>x.raw.phase==='finished'&&x.result.reason==='retained-own-completed-consumption').map(x=>[key([x.actor,x.record.event]),x])),metabolic=new Map(d.metabolicReceipts.map(x=>[key([x.actor,x.event]),x]));
 for(const a of d.rows){
  const {row:r,t,actorId:actor}=a,k=key(r.token);
  if(!r.token||r.token.actor!==actor)continue;
  if(r.kind==='request'){pending.set(k,{start:t,begin:r,actor});continue;}
  const q=pending.get(k);if(!q)continue;
  if(r.kind==='dispatch-return'){if(r.admitted&&!r.threw)q.dispatch=r;else pending.delete(k);continue;}
  if(r.kind==='censored'){pending.delete(k);continue;}if(r.kind!=='completion')continue;pending.delete(k);
  const b=q.begin,f=q.dispatch;if(!f||r.link!=='exact-active-or-synchronous-request'||!same(f.normalizedRequest,r.request)||r.request?.targetId==null||!Number.isFinite(r.result?.durationSeconds)||r.result.durationSeconds<=0||r.result.durationSeconds>r.end.at-b.start.at+1e-8||b.start.scene!==r.end.scene||b.start.epoch!==r.token.epoch||r.end.epoch!==r.token.epoch||!(b.recordSequence<f.recordSequence&&f.recordSequence<r.recordSequence))continue;
  const m=metabolic.get(key([actor,r.eventId])),x=finished.get(key([actor,r.eventId])),depleted=r.request.type==='sample'&&r.result.finishedMaterial===true&&r.result.ok===true;
  if(depleted&&(!x||!m||!same(m.receipt,r)||x.record.target!==r.request.targetId||x.record.ingestion!==r.result.ingestionId||x.record.at!==r.end.at||x.record.paid!==r.result.durationSeconds))continue;
  if(r.request.type==='sample'&&(!m||!same(m.receipt,r)))continue;
  out.push({actor,session:r.token.session,epoch:r.token.epoch,scene:r.end.scene,target:r.request.targetId,event:r.eventId,start:q.start,end:t,paid:r.result.durationSeconds,depleted,terminal:{request:r.request,result:r.result,token:r.token,link:r.link,begin:b.start,end:r.end,beginSequence:b.recordSequence,dispatchSequence:f.recordSequence,endSequence:r.recordSequence},ownFinishedWitness:depleted?x.record:null});
 }
 return out;
}
function metrics(qs){
 const result={n:qs.length,positive:qs.filter(x=>x.audit.depleted).length,estimates:{}};
 for(const k of modelKeys){
  const a=qs.filter(x=>x.prediction.localSupport[k]?.supported||k==='neutral'),score=xs=>({n:xs.length,brier:xs.reduce((s,x)=>s+(x.prediction[k].probability-Number(x.audit.depleted))**2,0),accuracy:xs.filter(x=>(x.prediction[k].probability>=.5)===x.audit.depleted).length,high:xs.filter(x=>x.prediction[k].probability>=.8).length,highCorrect:xs.filter(x=>x.prediction[k].probability>=.8&&x.audit.depleted).length,low:xs.filter(x=>x.prediction[k].probability<=.2).length,lowCorrect:xs.filter(x=>x.prediction[k].probability<=.2&&!x.audit.depleted).length});
  result.estimates[k]={all:score(qs),directSupport:score(a),onPoseSupported:score(qs.filter(x=>x.prediction.localSupport.pose.supported))};
 }
 return result;
}
const lives=[];
for(const file of files){
 const d=JSON.parse(zlib.gunzipSync(fs.readFileSync(file))),receipts=completeReceipts(d),reports=[];
 for(const actor of d.final.map(x=>x.id)){
  const fs=d.frames.filter(f=>f.actor===actor),poses=new Map(d.heldHandlingFrames.filter(x=>x.actor===actor).map(x=>[x.t,x])),own=intervals(fs,poses,'own'),peer=intervals(fs,poses,'peer'),auth=new WeakSet(),attest=(_s,r)=>auth.has(r)?r:null,models=new Map(),training=[],queries=[],excluded={},sights=[],pendingSight=new Map();
  const scopes=new Map();for(const x of d.rows.filter(x=>x.actorId===actor&&x.row.kind==='request')){const r=x.row;scopes.set(key([r.token.epoch,r.start.scene]),{actor,session:r.token.session,epoch:r.token.epoch,scene:r.start.scene});}
  function model(o){const k=key([o.epoch,o.scene]),s=scopes.get(k);if(!s)return null;if(!models.has(k))models.set(k,create(s,{attestOwn:attest,attestSight:attest}));return {s,m:models.get(k)};}
  const candidates=[],ownHistory=new Map(),frameByTick=new Map(fs.map(f=>[f.t,f]));
  // Receipt itself authenticates the end of one's own action. Never look
  // at a later sensory frame to decide that an earlier own sample is valid.
  // Peer has no such receipt access and requires visible boundaries.
  for(const r of receipts.filter(r=>r.actor===actor).sort((a,b)=>a.end-b.end)){
   const wanted=[];let valid=true;
   for(let t=Math.floor(r.start/15)*15+15;t<r.end;t+=15){
    const f=frameByTick.get(t),p=poses.get(t)?.own;
    if(!f||!f.awake||f.scene!==r.scene||f.epoch!==r.epoch||p?.visibility!=='handling'||p.item?.id!==r.target){valid=false;break;}
    wanted.push({actor:f.actor,scene:f.scene,epoch:f.epoch,subject:actor,t,...p});
   }
   if(!valid||wanted.length<4||wanted[0].t-r.start>15||r.end-wanted.at(-1).t>15){nil(excluded,'own-no-complete-paid-gesture');continue;}
   const k=key([r.scene,r.epoch,r.target]),history=ownHistory.get(k)??0;
   ownHistory.set(k,Math.min(history+1,128));
   candidates.push({t:r.end,kind:'own',o:{actor,scene:r.scene,epoch:r.epoch,target:r.target,frames:wanted,history},r});
  }
  for(const o of peer.events)candidates.push({t:o.queryTick,kind:'peer',o});
  candidates.sort((a,b)=>a.t-b.t||(a.kind==='peer'?-1:1));
  // The replay receives only individual-owned labels and observed sensory
  // windows. No peer terminal audit is executed until all estimates are frozen.
  // Positive sightings are processed in chronological order, interleaved
  // with the real local observations. Later sight never enters earlier scores.
  let fi=0;
  function advanceSight(until){
   while(fi<fs.length&&fs[fi].t<=until){const f=fs[fi++],p=poses.get(f.t);
    for(const [k,x] of pendingSight){if(f.t>x.end&&f.epoch===x.epoch&&f.scene===x.scene&&f.awake&&visible(f,p,x.target)){
     const sc=model(x),r={...sc.s,kind:'own-positive-identity-sight',target:x.target,t:f.t};auth.add(r);const result=sc.m.sight(r);assert.equal(result.reason,'reopened-by-positive-sight');assert.equal(sc.m.read(x.target,f.t+1).reason,'newer-positive-sight');
     sights.push({target:x.target,queryEnd:x.end,t:f.t,result:result.reason});pendingSight.delete(k);
    }}
   }
  }
  for(const c of candidates){
   advanceSight(c.t);
   const {o}=c,sc=model(o);if(!sc){nil(excluded,'no-scoped-own-session');continue;}
   const {s,m}=sc;
   if(c.kind==='own'){
    const r={...s,kind:'own-paid-held-effect',target:o.target,start:c.r.start,end:c.r.end,event:c.r.event,paid:c.r.paid,depleted:c.r.depleted,heldBefore:true};
    auth.add(r);const got=m.remember(o,r);if(got.reason!=='retained-own-paid-effect'){nil(excluded,got.reason);continue;}training.push({record:got.record,gesture:o.frames,ownReceipt:c.r});continue;
   }
   const r=m.observe({...s,...o});if(!r.record){nil(excluded,r.reason);continue;}
   const observed={...r.record,epoch:o.epoch,scene:o.scene,history:o.history,observed:{frames:o.frames,before:o.before,after:o.after},trainedEvents:m.inspect().records.filter(x=>x.end<o.start&&x.target!==o.target).map(x=>x.event)};
   queries.push(observed);pendingSight.set(key([o.epoch,o.scene,o.target]),observed);

  }
  advanceSight(Infinity);
  // Independent audit, from actual native peer terminal receipts only.
  for(const q of queries){
   const rs=receipts.filter(r=>r.actor===q.peer&&r.scene===q.scene&&r.target===q.target&&r.start<q.start&&q.start-r.start<=15&&r.end>q.observed.frames.at(-1).t&&r.end-q.observed.frames.at(-1).t<=15);
   q.audit=rs.length===1?{matched:true,depleted:rs[0].depleted,receipt:rs[0]}:{matched:false,reason:'no-unique-independent-terminal',n:rs.length};
   const later=fs.find(f=>f.t>q.end&&f.scene===q.scene&&f.epoch===q.epoch&&f.awake&&visible(f,poses.get(f.t),q.target));
   q.laterSight=later?{t:later.t,seconds:(later.t-q.end)/60,peerGrip:later.grips?.some(g=>g.body?.id===q.target),ownWorld:later.objectIds.includes(q.target),pose:poses.get(later.t)?.peer?.item?.id===q.target}:null;

   q.laterOwnDecisions=d.decisions.filter(x=>x.actor===actor&&x.epoch===q.epoch&&x.t>q.end&&(!later||x.t<later.t)&&x.action?.targetId===q.target).map(x=>({t:x.t,action:x.action,need:x.need,result:receipts.find(r=>r.actor===actor&&r.start===x.t&&r.target===q.target)?.terminal?.result??null}));
   q.laterSourcePursuits=(d.goalSnapshots??[]).filter(x=>x.phase==='decision'&&x.actor===actor&&x.epoch===q.epoch&&x.scene===q.scene&&x.technique?.sourceId===q.target&&x.t>q.end&&(!later||x.t<later.t)&&!x.inventory.includes(q.target)).map(x=>({t:x.t,action:x.action,need:x.need,body:x.body,technique:x.technique.id}));
   assert(q.trainedEvents.every(e=>training.some(t=>t.record.event===e&&t.record.end<q.start&&t.record.actor===actor)),'private-prefix provenance');
   for(const k of modelKeys)assert(q.prediction[k].events.every(e=>q.trainedEvents.includes(e)),'no introduced peer receipt');
  }
  const live=(d.peerResourceLive??[]).filter(x=>x.scope.actor===actor);
  let liveParity=null;
  if(live.length){
   const liveTraining=live.flatMap(x=>x.training),liveQueries=live.flatMap(x=>x.queries),liveSights=live.flatMap(x=>x.sights);
   const strip=q=>Object.fromEntries(Object.entries(q).filter(([k])=>!['audit','laterSight','laterOwnDecisions','laterSourcePursuits'].includes(k)));
   const replayTrain=training.map(t=>t.record),replayQuery=queries.map(strip);
   const diffs=(a,b)=>{const list=[];for(let i=0;i<Math.max(a.length,b.length);i++)if(!same(a[i],b[i]))list.push({index:i,live:a[i]??null,replay:b[i]??null});return list;};
   liveParity={training:{live:liveTraining.length,replay:replayTrain.length,differences:diffs(liveTraining,replayTrain)},queries:{live:liveQueries.length,replay:replayQuery.length,differences:diffs(liveQueries,replayQuery)},sights:{live:liveSights.length,replay:sights.length,differences:diffs(liveSights,sights)}};
  }
  const audited=queries.filter(q=>q.audit.matched);
  reports.push({actor,ownCandidates:own.events.length,ownExcluded:own.counts,peerCandidates:peer.events.length,peerExcluded:peer.counts,excluded,training,queries,sights,scopes:[...scopes.values()],liveParity,liveCalibration:live.some(x=>x.calibrations)?{calibrations:live.flatMap(x=>x.calibrations??[]),queries:live.flatMap(x=>x.calibratedQueries??[])}:null,metrics:metrics(audited)});
 }
 const audited=reports.flatMap(r=>r.queries.filter(q=>q.audit.matched)),result={seed:d.site.ecologySeed,seconds:d.seconds,rawSha256:d.rawSha256,report:reports,metrics:metrics(audited),reappearance:{positive:audited.filter(x=>x.audit.depleted&&x.laterSight).length,negative:audited.filter(x=>!x.audit.depleted&&x.laterSight).length},individualDecisionCandidates:audited.flatMap(x=>x.laterOwnDecisions).length,learnedSourceCandidates:audited.flatMap(x=>x.laterSourcePursuits).length};
 console.log(JSON.stringify({seed:result.seed,seconds:result.seconds,metrics:result.metrics,reappearance:result.reappearance,decisionCandidates:result.individualDecisionCandidates,learnedSourceCandidates:result.learnedSourceCandidates,training:reports.map(r=>({actor:r.actor,records:r.training.length,positive:r.training.filter(t=>t.record.depleted).length,queries:r.queries.length,nonMatched:r.queries.filter(q=>!q.audit.matched).length,excluded:r.excluded,peerExcluded:r.peerExcluded}))}));lives.push(result);
}
fs.writeFileSync(output,zlib.gzipSync(JSON.stringify({lives}),{level:9}));
