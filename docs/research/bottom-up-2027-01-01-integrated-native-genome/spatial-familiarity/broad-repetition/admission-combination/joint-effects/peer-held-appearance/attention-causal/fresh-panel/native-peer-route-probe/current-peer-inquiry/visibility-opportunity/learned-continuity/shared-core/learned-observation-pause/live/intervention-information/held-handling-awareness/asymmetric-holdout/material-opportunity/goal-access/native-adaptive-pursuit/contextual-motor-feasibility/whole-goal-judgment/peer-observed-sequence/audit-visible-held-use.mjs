// Broader naturally occurring precondition: first continuous view of an
// already-held peer item, whether or not acquisition was personally seen.
// No claim about how it was obtained. Every first eligible exposure is
// counted even if the peer never performs a visible later gesture.
import fs from 'node:fs';import a from 'node:assert/strict';import {features,predict} from './gesture-metric.mjs';import {createPrivateObservedSequenceMemory} from './private-observed-sequence-memory.mjs';
const cue=x=>JSON.stringify([x.shape,x.color,x.texture]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let checks=0;const ok=x=>{a.ok(x);checks++;},eq=(x,y)=>{a.deepEqual(x,y);checks++;};const all=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),frames=new Map(),handling=new Map(d.heldHandlingFrames.map(x=>[x.actor+':'+x.t,x])),results=[],events=[];for(const f of d.frames){frames.set(f.actor+':'+f.t,f);}
 const scopes=d.heldGestureLive.map(g=>g.scope),scopeKey=x=>JSON.stringify([x.actor,x.session,x.epoch,x.scene]),models=new Map(),get=s=>{const k=scopeKey(s);if(!models.has(k)){let permit=null;const m=createPrivateObservedSequenceMemory({actor:s.actor,session:s.session,epoch:s.epoch,scene:s.scene},(_,v)=>v===permit?v:null);models.set(k,{m,receive(e){permit=e;try{return m.receive(e);}finally{permit=null;}}});}return models.get(k);};
 const fAt=(actor,t)=>frames.get(actor+':'+t),hAt=(actor,t)=>handling.get(actor+':'+t),vis=(f,h,x)=>!!f?.awake&&f.peer?.id===x.peer&&f.epoch===x.epoch&&f.scene===x.scene&&((f.grips??[]).some(y=>y.visibility==='occupied'&&y.body?.id===x.target&&cue(y.body.appearance)===x.cue)||h?.peer?.visibility==='handling'&&h.peer.item?.id===x.target&&cue(h.peer.item.appearance)===x.cue);
 // First visible exposure per observed individual/scene/target. Do not use
 // actual future behavior or whether a gesture was later identifiable.
 const seen=new Set();for(const f of d.frames){
  if(!f.awake||!f.peer)continue;const g=scopes.find(x=>x.actor===f.actor&&x.epoch===f.epoch);if(!g)continue;
  for(const slot of f.grips??[]){if(slot.visibility!=='occupied'||!slot.body?.id)continue;const x={actor:f.actor,session:g.session,epoch:f.epoch,scene:f.scene,peer:f.peer.id,target:slot.body.id,cue:cue(slot.body.appearance),t:f.t,at:f.at};
   const k=JSON.stringify([scopeKey(x),x.peer,x.target]);if(seen.has(k))continue;seen.add(k);
   const s={actor:x.actor,session:x.session,epoch:x.epoch,scene:x.scene},r={s,appearance:x,reason:'no-visible-later-gesture',example:null,actual:null};results.push(r);events.push({at:x.at,kind:'query',r});
   const pool=d.heldGestureLive.find(y=>y.scope.actor===x.actor&&y.scope.session===x.session&&y.scope.epoch===x.epoch);
   const next=pool?.queries.filter(q=>q.peer===x.peer&&q.target===x.target&&q.start>x.t&&(q.end-x.t)/60<=30).sort((a,b)=>a.start-b.start)[0];if(!next)continue;
   let cont=true;for(let t=x.t;t<=next.end;t+=15){if(!vis(fAt(x.actor,t),hAt(x.actor,t),x)){cont=false;break;}}if(!cont){r.reason='visibility-gap-or-identity-lost';continue;}
   const before=hAt(x.actor,next.start-15),after=hAt(x.actor,next.end+15),fb=fAt(x.actor,next.start-15),fa=fAt(x.actor,next.end+15);
   if(fb?.peer?.id!==x.peer||fa?.peer?.id!==x.peer||before?.peer?.visibility==='handling'||after?.peer?.visibility==='handling'){r.reason='unseen-gesture-boundary';continue;}
   const motion=[];for(let t=next.start;t<=next.end;t+=15){const h=hAt(x.actor,t)?.peer;if(h?.visibility!=='handling'||h.item?.id!==x.target){cont=false;break;}motion.push({...h,t});}if(!cont){r.reason='incomplete-gesture';continue;}
   const earlier=pool.templates.filter(e=>e.actor===x.actor&&e.epoch===x.epoch&&e.scene===x.scene&&e.end<next.start).slice(-64);for(const t of earlier)ok(t.paid>0&&t.end<next.start&&t.actor===x.actor&&t.token.actor===x.actor);
   const vec=features(motion);ok(vec);const replay=predict(earlier,vec);eq(replay,next.prediction);
   const t0=fAt(x.actor,next.start),t1=fAt(x.actor,next.end+15);
   // Independent actual gesture label for validation, not a memory input.
   const peerRequests=d.rows.filter(y=>y.actorId===x.peer&&y.row.kind==='request'&&y.t<=next.start&&next.start-y.t<=15),candidates=peerRequests.flatMap(y=>d.rows.filter(z=>z.actorId===x.peer&&z.row.kind==='completion'&&same(z.row.token,y.row.token)&&z.t>=next.end&&z.t-next.end<=15&&z.row.result?.durationSeconds>0).map(z=>({start:y.t,end:z.t,event:z.row.eventId,motor:z.row.request.type,target:z.row.request.targetId})));
   r.actual=candidates.length===1?candidates[0]:null;r.pattern=next;
   if(replay.reason!=='tentative-own-pattern-match'){r.reason='unknown-gesture';continue;}
   const e={...s,peer:x.peer,target:x.target,cue:x.cue,precondition:'visible-peer-held-item',step:replay.motor,event:String(next.start)+':'+x.target,appearedAt:x.at,actionAt:t0.at,recognizedAt:t1.at,continuous:true,recognition:'own-pattern-tentative'};
   r.reason='continuous-visible-tentative-use';r.example=e;events.push({at:e.recognizedAt,kind:'receive',r});
  }
 }
 events.sort((a,b)=>a.at-b.at||Number(a.kind==='receive')-Number(b.kind==='receive'));
 for(const {at,kind,r} of events){const m=get(r.s);if(kind==='query'){r.prediction=m.m.read({...r.s,cue:r.appearance.cue,target:r.appearance.target,precondition:'visible-peer-held-item',at});for(const id of r.prediction.events??[]){const p=m.m.inspect().find(x=>x.event===id);ok(p&&p.recognizedAt<at&&p.target!==r.appearance.target&&p.actor===r.s.actor);}}
 else eq(m.receive(r.example).reason,'retained-tentative-peer-sequence');}
 const witness=results.filter(r=>r.example),verified=witness.filter(r=>r.actual),predicted=results.filter(r=>r.prediction?.reason==='tentative-observed-next-step'),vp=predicted.filter(r=>r.actual),r={site:d.site.ecologySeed,arm:d.routeArm,exposures:results.length,witnesses:witness.length,verified:verified.length,recognizedCorrect:verified.filter(r=>r.example.step===r.actual.motor&&r.example.target===r.actual.target).length,predictions:predicted.length,verifiedPredictions:vp.length,correctPredictions:vp.filter(r=>r.prediction.step===r.actual.motor&&r.appearance.target===r.actual.target).length,reasons:Object.fromEntries([...new Set(results.map(r=>r.reason))].map(k=>[k,results.filter(r=>r.reason===k).length])),results};all.push(r);console.log(JSON.stringify({...r,results:undefined}));
}
const total={checks,lives:all.length};for(const k of ['exposures','witnesses','verified','recognizedCorrect','predictions','verifiedPredictions','correctPredictions'])total[k]=all.reduce((s,x)=>s+x[k],0);fs.writeFileSync(process.argv[2],JSON.stringify({total,lives:all},null,2)+'\n');console.log(JSON.stringify(total));
