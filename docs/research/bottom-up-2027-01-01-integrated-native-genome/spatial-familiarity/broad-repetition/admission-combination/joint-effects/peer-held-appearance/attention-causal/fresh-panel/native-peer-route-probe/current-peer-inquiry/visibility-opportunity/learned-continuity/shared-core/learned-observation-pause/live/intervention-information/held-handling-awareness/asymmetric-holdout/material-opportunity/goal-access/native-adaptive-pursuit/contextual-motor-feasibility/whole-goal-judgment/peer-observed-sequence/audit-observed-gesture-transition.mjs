// A richer observational temporal context: the observer recognizes a
// gesture on a visible item, then sees the next use of that same item.
// The first perceived movement (not a hidden intention) is a prerequisite.
import fs from 'node:fs';import a from 'node:assert/strict';import {features,predict} from './gesture-metric.mjs';import {createPrivateObservedSequenceMemory} from './private-observed-sequence-memory.mjs';
const cue=x=>JSON.stringify([x.shape,x.color,x.texture]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let checks=0;const ok=x=>{a.ok(x);checks++;},eq=(x,y)=>{a.deepEqual(x,y);checks++;};const all=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),frames=new Map(d.frames.map(f=>[f.actor+':'+f.t,f])),handling=new Map(d.heldHandlingFrames.map(x=>[x.actor+':'+x.t,x])),results=[],events=[];
 const key=x=>JSON.stringify([x.actor,x.session,x.epoch,x.scene]),ms=new Map(),get=s=>{const k=key(s);if(!ms.has(k)){let permit=null;const m=createPrivateObservedSequenceMemory({actor:s.actor,session:s.session,epoch:s.epoch,scene:s.scene},(_,v)=>v===permit?v:null);ms.set(k,{m,receive(e){permit=e;try{return m.receive(e);}finally{permit=null;}}});}return ms.get(k);};
 const fAt=(actor,t)=>frames.get(actor+':'+t),hAt=(actor,t)=>handling.get(actor+':'+t),vis=(f,h,x)=>!!f?.awake&&f.peer?.id===x.peer&&f.epoch===x.epoch&&f.scene===x.scene&&((f.grips??[]).some(y=>y.visibility==='occupied'&&y.body?.id===x.target&&cue(y.body.appearance)===x.cue)||h?.peer?.visibility==='handling'&&h.peer.item?.id===x.target&&cue(h.peer.item.appearance)===x.cue);
 for(const pool of d.heldGestureLive){
  const obs=[];for(const q of pool.queries){
   const f0=fAt(q.actor,q.start),f1=fAt(q.actor,q.end+15),p0=hAt(q.actor,q.start)?.peer; if(!f0||!f1||p0?.visibility!=='handling'||p0.item?.id!==q.target)continue;
   const s={actor:q.actor,session:pool.scope.session,epoch:pool.scope.epoch,scene:f0.scene},x={...s,peer:q.peer,target:q.target,cue:cue(p0.item.appearance)};
   const prior=pool.templates.filter(r=>r.actor===q.actor&&r.epoch===s.epoch&&r.scene===s.scene&&r.end<q.start).slice(-64);for(const t of prior)ok(t.paid>0&&t.actor===q.actor&&t.end<q.start);
   const motion=[];let valid=true;for(let t=q.start;t<=q.end;t+=15){const h=hAt(q.actor,t)?.peer;if(h?.visibility!=='handling'||h.item?.id!==q.target||!vis(fAt(q.actor,t),hAt(q.actor,t),x)){valid=false;break;}motion.push({...h,t});}
   if(!valid)continue;const vec=features(motion);if(!vec)continue;const p=predict(prior,vec);eq(p,q.prediction);
   const peerRequests=d.rows.filter(y=>y.actorId===q.peer&&y.row.kind==='request'&&y.t<=q.start&&q.start-y.t<=15),candidates=peerRequests.flatMap(y=>d.rows.filter(z=>z.actorId===q.peer&&z.row.kind==='completion'&&same(z.row.token,y.row.token)&&z.t>=q.end&&z.t-q.end<=15&&z.row.result?.durationSeconds>0).map(z=>({start:y.t,end:z.t,event:z.row.eventId,motor:z.row.request.type,target:z.row.request.targetId})));
   obs.push({s,x,start:q.start,end:q.end,startAt:f0.at,recognizedAt:f1.at,recognized:p.reason==='tentative-own-pattern-match'?p.motor:null,actual:candidates.length===1?candidates[0]:null});
  }
  for(const first of obs.filter(x=>x.recognized)){
   const precondition='visible-recognized-gesture:'+first.recognized,r={s:first.s,first,precondition,reason:'no-continuous-next-use',example:null,actual:null};results.push(r);events.push({at:first.recognizedAt,kind:'query',r});
   const next=obs.filter(x=>x.x.target===first.x.target&&x.x.peer===first.x.peer&&x.start>first.end+15&&x.recognizedAt-first.recognizedAt<=30).sort((a,b)=>a.start-b.start)[0];if(!next)continue;
   let cont=true;for(let t=first.end+15;t<=next.end;t+=15){if(!vis(fAt(first.s.actor,t),hAt(first.s.actor,t),first.x)){cont=false;break;}}if(!cont){r.reason='visibility-gap-or-identity-lost';continue;}
   r.next=next;r.actual=next.actual;if(!next.recognized){r.reason='unknown-next-gesture';continue;}
   const e={...first.s,peer:first.x.peer,target:first.x.target,cue:first.x.cue,precondition,step:next.recognized,event:String(first.start)+':'+String(next.start)+':'+first.x.target,appearedAt:first.recognizedAt,actionAt:next.startAt,recognizedAt:next.recognizedAt,continuous:true,recognition:'own-pattern-tentative'};
   r.reason='continuous-visible-gesture-transition';r.example=e;events.push({at:e.recognizedAt,kind:'receive',r});
  }
 }
 events.sort((a,b)=>a.at-b.at||Number(a.kind==='receive')-Number(b.kind==='receive'));
 for(const {at,kind,r} of events){const m=get(r.s);if(kind==='query'){r.prediction=m.m.read({...r.s,cue:r.first.x.cue,target:r.first.x.target,precondition:r.precondition,at});for(const id of r.prediction.events??[]){const p=m.m.inspect().find(x=>x.event===id);ok(p&&p.recognizedAt<at&&p.target!==r.first.x.target&&p.actor===r.s.actor);}}
 else eq(m.receive(r.example).reason,'retained-tentative-peer-sequence');}
 const witnesses=results.filter(r=>r.example),verified=witnesses.filter(r=>r.first.actual&&r.actual),preds=results.filter(r=>r.prediction?.reason==='tentative-observed-next-step'),vp=preds.filter(r=>r.actual),r={site:d.site.ecologySeed,arm:d.routeArm,firstGestures:results.length,witnesses:witnesses.length,verified:verified.length,correctTransitions:verified.filter(r=>r.first.actual.motor===r.first.recognized&&r.first.actual.target===r.first.x.target&&r.example.step===r.actual.motor&&r.example.target===r.actual.target).length,predictions:preds.length,verifiedPredictions:vp.length,correctPredictions:vp.filter(r=>r.prediction.step===r.actual.motor&&r.first.x.target===r.actual.target).length,reasons:Object.fromEntries([...new Set(results.map(r=>r.reason))].map(k=>[k,results.filter(r=>r.reason===k).length])),results};all.push(r);console.log(JSON.stringify({...r,results:undefined}));
}
const total={checks,lives:all.length};for(const k of ['firstGestures','witnesses','verified','correctTransitions','predictions','verifiedPredictions','correctPredictions'])total[k]=all.reduce((s,x)=>s+x[k],0);fs.writeFileSync(process.argv[2],JSON.stringify({total,lives:all},null,2)+'\n');console.log(JSON.stringify(total));
