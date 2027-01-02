import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createPrivateObservedSequenceMemory} from './private-observed-sequence-memory.mjs';import {features,predict} from './gesture-metric.mjs';
const h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;},ok=x=>{a.ok(x);checks++;};
const all=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),frames=new Map(d.frames.map(x=>[x.actor+':'+x.t,x])),handling=new Map(d.heldHandlingFrames.map(x=>[x.actor+':'+x.t,x])),results=[],events=[];
 const cue=x=>JSON.stringify([x.shape,x.color,x.texture]),scopeKey=x=>JSON.stringify([x.actor,x.session,x.epoch,x.scene]),models=new Map(),get=s=>{const k=scopeKey(s);if(!models.has(k)){let permit=null;const m=createPrivateObservedSequenceMemory({actor:s.actor,session:s.session,epoch:s.epoch,scene:s.scene},(_,v)=>v===permit?v:null);models.set(k,{m,receive(e){permit=e;try{return m.receive(e);}finally{permit=null;}}});}return models.get(k);};
 const fAt=(actor,t)=>frames.get(actor+':'+t),hAt=(actor,t)=>handling.get(actor+':'+t),vis=(f,h,x)=>!!f?.awake&&f.peer?.id===x.peer&&f.epoch===x.epoch&&f.scene===x.scene&&((f.grips??[]).some(y=>y.visibility==='occupied'&&y.body?.id===x.target&&cue(y.body.appearance)===x.cue)||h?.peer?.visibility==='handling'&&h.peer.item?.id===x.target&&cue(h.peer.item.appearance)===x.cue);
 for(const x of d.peerAppearanceObserved){
  const s={actor:x.observer,session:x.session,epoch:x.epoch,scene:x.scene};
  const before=fAt(x.observer,x.begin),after=fAt(x.observer,x.t),b=before?.grips?.find(y=>y.slot===x.slot),v=after?.grips?.find(y=>y.slot===x.slot);
  ok(before?.awake&&after?.awake&&before.peer?.id===x.peer&&after.peer?.id===x.peer);eq(x.t-x.begin,15);eq(b?.visibility,'empty');eq(v?.visibility,'occupied');eq(v?.body.id,x.target);eq(cue(v.body.appearance),x.cue);
  const pool=d.heldGestureLive.find(y=>y.scope.actor===x.observer&&y.scope.session===x.session&&y.scope.epoch===x.epoch);
  const next=pool?.queries.filter(q=>q.peer===x.peer&&q.target===x.target&&q.start>x.t&&(q.end-x.t)/60<=30).sort((a,b)=>a.start-b.start)[0];
  const r={s,appearance:x,reason:'no-recognized-next-gesture',example:null,actual:null};results.push(r);events.push({at:x.at,kind:'query',r});
  if(!next)continue;
  let continuous=true;for(let t=x.t;t<=next.end;t+=15){if(!vis(fAt(x.observer,t),hAt(x.observer,t),x)){continuous=false;break;}}if(!continuous){r.reason='visibility-gap-or-identity-lost';continue;}
  const boundaryBefore=hAt(x.observer,next.start-15),boundaryAfter=hAt(x.observer,next.end+15),fb=fAt(x.observer,next.start-15),fa=fAt(x.observer,next.end+15);
  if(fb?.peer?.id!==x.peer||fa?.peer?.id!==x.peer||boundaryBefore?.peer?.visibility==='handling'||boundaryAfter?.peer?.visibility==='handling'){r.reason='unseen-gesture-boundary';continue;}
  const motion=[];for(let t=next.start;t<=next.end;t+=15){const p=hAt(x.observer,t)?.peer;if(p?.visibility!=='handling'||p.item?.id!==x.target){continuous=false;break;}motion.push({...p,t});}
  if(!continuous){r.reason='incomplete-gesture';continue;}
  const earlier=pool.templates.filter(e=>e.actor===x.observer&&e.epoch===x.epoch&&e.scene===x.scene&&e.end<next.start).slice(-64);
  for(const t of earlier){ok(t.paid>0&&t.end<next.start&&t.actor===x.observer&&t.token.actor===x.observer);}
  const vec=features(motion);ok(vec);const replay=predict(earlier,vec);eq(replay,next.prediction);
  if(replay.reason!=='tentative-own-pattern-match'){r.reason='unknown-gesture';continue;}
  const t0=fAt(x.observer,next.start),t1=fAt(x.observer,next.end+15);ok(t0&&t1);
  // No hidden action labels enter this receipt. Actual peer actions are only
  // checked separately below for scientific accuracy of the observation.
  const e={...s,peer:x.peer,target:x.target,cue:x.cue,precondition:'new-visible-peer-holding',step:replay.motor,event:String(next.start)+':'+x.target,appearedAt:x.at,actionAt:t0.at,recognizedAt:t1.at,continuous:true,recognition:'own-pattern-tentative'};
  r.reason='continuous-visible-tentative-sequence';r.example=e;r.pattern=next;events.push({at:e.recognizedAt,kind:'receive',r});
  const peerRequests=d.rows.filter(y=>y.actorId===x.peer&&y.row.kind==='request'&&y.t<=next.start&&next.start-y.t<=15);
  const candidates=peerRequests.flatMap(y=>d.rows.filter(z=>z.actorId===x.peer&&z.row.kind==='completion'&&same(z.row.token,y.row.token)&&z.t>=next.end&&z.t-next.end<=15&&z.row.result?.durationSeconds>0).map(z=>({start:y.t,end:z.t,event:z.row.eventId,motor:z.row.request.type,target:z.row.request.targetId})));
  r.actual=candidates.length===1?candidates[0]:null;
 }
 events.sort((a,b)=>a.at-b.at||Number(a.kind==='receive')-Number(b.kind==='receive'));
 for(const {at,kind,r} of events){const m=get(r.s);
  if(kind==='query'){r.prediction=m.m.read({...r.s,cue:r.appearance.cue,target:r.appearance.target,precondition:'new-visible-peer-holding',at});for(const id of r.prediction.events??[]){const prev=m.m.inspect().find(v=>v.event===id);ok(prev&&prev.recognizedAt<at&&prev.target!==r.appearance.target&&prev.actor===r.s.actor);}}
  else eq(m.receive(r.example).reason,'retained-tentative-peer-sequence');
 }
 const witnessed=results.filter(r=>r.example),verifiable=witnessed.filter(r=>r.actual),correct=verifiable.filter(r=>r.example.step===r.actual.motor&&r.example.target===r.actual.target),queries=results.filter(r=>r.prediction?.reason==='tentative-observed-next-step'),actualPred=queries.filter(r=>r.actual),count={site:d.site.ecologySeed,arm:d.routeArm,appearances:results.length,witnessed:witnessed.length,verifiable:verifiable.length,recognitionCorrect:correct.length,learnedPredictions:queries.length,verifiablePredictions:actualPred.length,predictionCorrect:actualPred.filter(r=>r.prediction.step===r.actual.motor&&r.appearance.target===r.actual.target).length,reasonCounts:Object.fromEntries([...new Set(results.map(r=>r.reason))].map(k=>[k,results.filter(r=>r.reason===k).length])),results};all.push(count);console.log(JSON.stringify({...count,results:undefined}));
}
const total={checks,lives:all.length};for(const k of ['appearances','witnessed','verifiable','recognitionCorrect','learnedPredictions','verifiablePredictions','predictionCorrect'])total[k]=all.reduce((s,x)=>s+x[k],0);fs.writeFileSync(process.argv[2],JSON.stringify({total,lives:all},null,2)+'\n');console.log(JSON.stringify(total));
