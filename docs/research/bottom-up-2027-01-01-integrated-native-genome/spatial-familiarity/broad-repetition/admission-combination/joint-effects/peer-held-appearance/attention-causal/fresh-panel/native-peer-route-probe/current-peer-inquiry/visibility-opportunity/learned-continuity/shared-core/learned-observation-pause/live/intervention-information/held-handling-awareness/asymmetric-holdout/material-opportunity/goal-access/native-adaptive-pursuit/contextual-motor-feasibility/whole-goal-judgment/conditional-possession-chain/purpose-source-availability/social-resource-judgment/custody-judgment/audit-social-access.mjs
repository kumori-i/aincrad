// Independent verification against native receipts and raw visible frames.
// This does not call the predictor/host bridge under test.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
const [out,tracePath,proofPath]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),d=read(tracePath),proof=read(proofPath).lives[0],key=x=>JSON.stringify(x);
const streams=new Map(),poses=new Map(d.heldHandlingFrames.map(p=>[key([p.actor,p.t]),p]));
for(const x of d.rows){if(!x.row.token)continue;const k=key(x.row.token);(streams.get(k)??(streams.set(k,[]),streams.get(k))).push(x);}
let count=0,queries=0,contextChecks=0,priors=0,liveChecks=0;const perActor=[];
function sensory(f){
 const p=poses.get(key([f.actor,f.t])),peer=new Set(f.awake&&f.peer?.id?(f.grips??[]).filter(g=>g.visibility==='occupied').map(g=>g.body.id):[]);
 if(f.awake&&f.peer?.id&&p?.peer?.visibility==='handling')peer.add(p.peer.item.id);
 return {scene:new Set(f.awake?(f.objectIds??f.objects.map(o=>o.id)):[]),peer};
}
function close(a,b){return Math.hypot(a.x-b.x,a.y-b.y)<=8;}
for(const p of proof.actors){
 const {actor,epoch,session}=p.scope,known=new Map(),frames=d.frames.filter(f=>f.actor===actor&&f.epoch===epoch),obs=new Map(p.observations.map(x=>[key([x.scene,x.t]),x]));
 // observed frame list itself validates order and sensory projection
 for(const f of frames){const o=obs.get(key([f.scene,f.t]));if(!o)continue;const z=sensory(f);a.equal(o.sceneCount,z.scene.size);a.deepEqual(new Set(o.peerIds),z.peer);a.equal(o.awake,f.awake);contextChecks++;}
 for(const q of p.attempts){
  const rs=streams.get(key({session,actor,epoch,sequence:q.sequence}));a.ok(rs?.length);
  const r=rs.find(x=>x.row.kind==='request');a.equal(r.t,q.t);a.equal(r.row.start.scene,q.scene);a.deepEqual(r.row.start.position,q.position);
  const decision=d.decisions.filter(x=>x.actor===actor&&x.epoch===epoch&&x.t===q.t&&x.at===r.row.start.at&&x.action?.targetId===q.target&&x.action.type===q.motor);a.equal(decision.length,1);
  const previous=frames.filter(f=>f.t<q.t&&f.scene===q.scene&&obs.has(key([f.scene,f.t]))).at(-1);
  let ctx={kind:'unresolved',frameTick:null};if(previous?.awake&&q.t-previous.t<=15&&close(q.position,previous.position)){
   ctx.frameTick=previous.t;const z=sensory(previous),s=z.scene.has(q.target),g=z.peer.has(q.target);
   if(s&&!g)ctx.kind='scene-visible';
   if(g&&!s)ctx={kind:'peer-contact',frameTick:previous.t,peer:previous.peer.id};
   if(!s&&!g){for(let i=frames.length-1;i>=0;i--){const f=frames[i];if(f.t>=q.t||f.scene!==q.scene||!obs.has(key([f.scene,f.t])))continue;if(q.t-f.t>240)break;const v=sensory(f),x=v.scene.has(q.target),y=v.peer.has(q.target);if(x)break;if(y){ctx={kind:'recent-peer-contact',frameTick:previous.t,lastPeerTick:f.t,peer:f.peer.id};break;}}}
  }
  a.deepEqual(q.prediction.context,ctx);queries++;
  // Native actions can finish and immediately request another action in the
  // same tick. Prior completion records at this tick are excluded from
  // evidence even if they were already received, but can evict old records.
  const past=p.results.filter(x=>x.scene===q.scene&&(x.end<q.t||x.end===q.t&&x.audit.completionRecord<r.row.recordSequence)).slice(-128).filter(x=>x.end<q.t&&x.target!==q.target&&x.motor===q.motor);
  function aggregate(xs){const groups=new Map();for(const r of xs){(groups.get(r.target)??(groups.set(r.target,[]),groups.get(r.target))).push(r);}const examples=[...groups].map(([target,x])=>({target,refused:x.filter(z=>z.refused).length/x.length,events:x.map(z=>z.event)}));return {probability:(1+examples.reduce((s,z)=>s+z.refused,0))/(2+examples.length),distinct:examples.length,examples};}
  const base=aggregate(past),local=aggregate(past.filter(r=>r.context.kind===ctx.kind)),supported=ctx.kind!=='unresolved'&&local.distinct>=3;
  a.deepEqual(q.prediction.base,base);a.deepEqual(q.prediction.local,local);a.equal(q.prediction.supported,supported);a.equal(q.prediction.probability,supported?local.probability:base.probability);priors++;
 }
 for(const r of p.results){const rs=streams.get(key(r.audit.token)),q=rs.find(x=>x.row.kind==='request'),c=rs.find(x=>x.row.kind==='completion'),b=rs.find(x=>x.row.kind==='dispatch-return');a.ok(q&&c&&b);a.equal(q.t,r.start);a.equal(c.t,r.end);a.equal(c.row.eventId,r.event);a.equal(c.row.request.targetId,r.target);a.equal(c.row.request.type,r.motor);a.equal(c.row.link,'exact-active-or-synchronous-request');a.equal(c.row.end.scene,r.scene);a.equal(c.row.end.epoch,epoch);a.equal(b.row.threw,false);a.equal(b.row.admitted,!r.refused);a.equal(b.row.synchronousCompletion,r.refused);a.equal(c.row.result.code,r.audit.code);a.equal(c.row.result.durationSeconds??0,r.paid);
  if(r.refused){a.equal(r.paid,0);a.equal(c.row.end.at,q.row.start.at);a.equal(c.row.result.ok,false);a.equal(b.row.result.eventId,r.event);a.ok(q.row.recordSequence<c.row.recordSequence&&c.row.recordSequence<b.row.recordSequence);}
  else {a.ok(r.paid>0&&r.paid<=c.row.end.at-q.row.start.at+1e-8);a.deepEqual(b.row.normalizedRequest,c.row.request);a.ok(q.row.recordSequence<b.row.recordSequence&&b.row.recordSequence<c.row.recordSequence);}
  count++;
 }
 const l=d.socialAccessLive?.find(x=>key(x.scope)===key(p.scope));if(l){a.deepEqual(l,p);liveChecks+=p.attempts.length+p.results.length+p.observations.length;}
 perActor.push({actor,attempts:p.attempts.length,receipts:p.results.length,liveCompared:!!l,contexts:Object.fromEntries([...new Set(p.results.map(x=>x.context.kind))].map(k=>[k,p.results.filter(x=>x.context.kind===k).length]))});
}
if(d.socialAccessLive?.length)a.equal(d.socialAccessLive.length,proof.actors.length);
const summary={seed:d.site.ecologySeed,rawSha256:d.rawSha256,paidOrRefusedReceipts:count,queryContexts:queries,independentEarlierForecasts:priors,sensoryFrames:contextChecks,liveExactRecords:liveChecks,perActor};fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary));
