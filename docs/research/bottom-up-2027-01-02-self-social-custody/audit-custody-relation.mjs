// Independent sensory/receipt/statistical audit. Deliberately does not
// import the learner or native adapter being tested.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
const [out,traceFile,proofFile]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),d=read(traceFile),P=read(proofFile).lives[0],key=x=>JSON.stringify(x),same=(x,y)=>key(x)===key(y),distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),cue=o=>JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k]));
const old=new Map(d.frames.map(f=>[key([f.actor,f.t]),f])),poses=new Map(d.heldHandlingFrames.map(f=>[key([f.actor,f.t]),f])),raw=new Map(d.selfCustodyFrames.map(f=>[key([f.actor,f.t]),f])),tokens=new Map(),snap=new Map();
for(const x of d.rows)if(x.row.token){const k=key(x.row.token);if(!tokens.has(k))tokens.set(k,[]);tokens.get(k).push(x);}
for(const x of d.goalSnapshots){const k=key([x.actor,x.t,x.phase]);if(!snap.has(k))snap.set(k,[]);snap.get(k).push(x);}
let visibleAgreement=0,ownOnlySceneFrames=0,projectionCrossChecks=0;
for(const f of d.selfCustodyFrames){
 const x=old.get(key([f.actor,f.t])),p=poses.get(key([f.actor,f.t]));a.ok(x&&p);a.equal(x.awake,f.awake);a.equal(x.scene,f.scene);a.deepEqual(x.position,f.position);a.deepEqual(f.own.handling,p.own);
 if(x.peer){a.equal(x.peer.id,f.peer.id);a.deepEqual(x.peer.position,f.peer.position);a.deepEqual(x.grips,f.peer.grips);a.deepEqual(p.peer,f.peer.handling);a.deepEqual(x.objectIds,f.objects.map(y=>y.id));visibleAgreement++;
  const g=raw.get(key([x.peer.id,x.t]));if(g?.own.grips&&f.peer.grips)for(const h of f.peer.grips)if(h.visibility==='occupied'){const z=g.own.grips.find(y=>y.slot===h.slot);if(z?.visibility==='occupied'){a.deepEqual(h,z,'same physical slot both viewpoints');projectionCrossChecks++;}}
 }else {a.equal(f.peer,null);if(f.objects.length)ownOnlySceneFrames++;}
 for(const y of f.objects){a.equal(y.scene,f.scene);a.ok(distance(y.position,f.position)<=400+1e-8);}
}
function rel(scope,begin,end,role,target){
 const x=raw.get(key([scope.actor,begin])),y=raw.get(key([scope.actor,end]));a.ok(x&&y);a.equal(end-begin,15);
 a.ok(x.awake&&y.awake&&x.scene===scope.scene&&y.scene===scope.scene&&x.epoch===scope.epoch&&y.epoch===scope.epoch);
 a.ok(x[role]&&y[role]&&x[role].id===y[role].id&&distance(x.position,y.position)<=8&&distance(x[role].position,y[role].position)<=20);
 function sample(f){const world=f.objects.filter(o=>o.id===target&&o.motion==='still'&&o.count>0),body=(f[role].grips??[]).filter(g=>g.visibility==='occupied'&&g.body.id===target&&distance(g.position,f[role].position)<=24).map(g=>({cue:cue(g.body),position:g.position}));
  const h=f[role].handling;
  if(h?.visibility==='handling'&&h.item.id===target&&distance(h.item.position,f[role].position)<=24)body.push({cue:cue(h.item),position:h.item.position});
  a.ok(!(world.length&&body.length),'contradictory scene/body positive sight');a.ok(world.length===1||body.length>0,'positive identity missing');
  a.ok(body.every(g=>g.cue===body[0].cue),'contact appearance conflict');
  return world.length?{kind:'scene',cue:cue(world[0]),position:world[0].position}:{kind:'body',...body.at(-1)};
 }
 const v=sample(x),w=sample(y);a.equal(v.cue,w.cue);return {relation:v.kind+'-'+w.kind,cue:v.cue,subject:x[role].id,from:v.position,to:w.position};
}
function physical(token,expected){
 const g=tokens.get(key(token)),r=g.find(x=>x.row.kind==='request'),b=g.find(x=>x.row.kind==='dispatch-return'),c=g.find(x=>x.row.kind==='completion');a.ok(r&&b&&c);
 a.equal(b.row.admitted,true);a.equal(b.row.threw,false);a.equal(c.row.link,'exact-active-or-synchronous-request');a.ok(r.row.recordSequence<b.row.recordSequence&&b.row.recordSequence<c.row.recordSequence);a.deepEqual(b.row.normalizedRequest,c.row.request);a.equal(c.row.request.targetId,expected.target);a.equal(c.row.eventId,expected.event);a.equal(c.row.result.durationSeconds,expected.paid);a.ok(expected.paid>0&&expected.paid<=c.row.end.at-r.row.start.at+1e-8);
 const before=(snap.get(key([token.actor,r.t,'decision']))??[]).filter(x=>same(x.action,c.row.request)&&x.at===r.row.start.at),after=(snap.get(key([token.actor,c.t,'completion']))??[]).filter(x=>x.receipt?.eventId===c.row.eventId&&same(x.receipt.token,token));a.equal(before.length,1);a.equal(after.length,1);a.deepEqual(after[0].receipt.result,c.row.result);
 a.equal(Number(after[0].inventory.includes(expected.target))-Number(before[0].inventory.includes(expected.target)),expected.delta);
 if(expected.delta===1){a.equal(c.row.result.materialId,expected.target);a.deepEqual(after[0].inventory,[...before[0].inventory,expected.target]);}
 if(expected.delta===-1)a.deepEqual(after[0].inventory,before[0].inventory.filter(x=>x!==expected.target));
 return c.t;
}
function retained(xs){const counts=new Map(),tail=[];for(let i=xs.length-1;i>=0;i--){const r=xs[i],n=counts.get(r.relation)??0;if(n>=64)continue;counts.set(r.relation,n+1);tail.push(r);}return tail.reverse();}
function rate(rows){const groups=new Map();for(const r of rows){if(!groups.has(r.target))groups.set(r.target,[]);groups.get(r.target).push(r);}
 const counts=[1,1,1],examples=[];for(const [target,g] of groups){const p=[-1,0,1].map(k=>g.filter(x=>x.delta===k).length/g.length);p.forEach((x,i)=>counts[i]+=x);examples.push({target,events:g.map(x=>x.event),probabilities:p});}
 return {probabilities:counts.map(x=>x/(3+groups.size)),distinct:groups.size,examples,supported:groups.size>=3};
}
let own=0,predictions=0,peer=0,sensory=0,earlierBeforeOwn=0;
for(const p of P.reports){
 const all=p.training.map(x=>x.record);
 function verifyPrediction(prior,z){
  const q=z.observation,eligible=retained(prior).filter(r=>r.scene===q.scene&&r.end<q.begin&&r.target!==q.target); // each portable scene has its own cap
  const base=rate(eligible),local=rate(eligible.filter(r=>r.relation===q.relation)),chosen=local.supported?local:base,max=Math.max(...chosen.probabilities),delta=local.supported&&chosen.probabilities.filter(x=>x===max).length===1?chosen.probabilities.indexOf(max)-1:null;
  a.deepEqual(z.base,base);a.deepEqual(z.local,local);a.equal(z.supported,local.supported);a.deepEqual(z.probabilities,chosen.probabilities);a.equal(z.delta,delta);
  if(z.trainingEvents)a.deepEqual(z.trainingEvents,eligible.map(x=>x.event));predictions++;
 }
 for(let i=0;i<p.training.length;i++){
  const t=p.training[i],r=t.record,k=rel(r,r.begin,r.end,'own',r.target);for(const x of ['relation','cue','subject','from','to'])a.deepEqual(r[x],k[x]);
  a.equal(r.actor,p.scope.actor);const c=physical(t.audit.token,r);a.ok(r.begin<c&&c<=r.end);a.equal(c,r.completion);verifyPrediction(all.slice(0,i).filter(z=>z.scene===r.scene),t.beforeLearning);own++;sensory++;
 }
 for(const q of p.queries){const r=q.observation,k=rel(r,r.begin,r.end,'peer',r.target);for(const x of ['relation','cue','subject','from','to'])a.deepEqual(r[x],k[x]);
  verifyPrediction(all.filter(z=>z.scene===r.scene&&z.end<r.end),q);sensory++;
  if(q.audit.matched){const c=physical(q.audit.token,q.audit);a.ok(r.begin<c&&c<=r.end);a.equal(q.audit.actor,r.subject);peer++;if(q.supported&&!q.observerEarlierOwnContact)earlierBeforeOwn++;}
 }
}
const summary={seed:d.site.ecologySeed,rawSha256:d.rawSha256,ownPaidSensoryReceipts:own,independentForecastChecks:predictions,positiveRelationChecks:sensory,verifiedPeerReceipts:peer,supportedBeforeOwnContact:earlierBeforeOwn,ordinaryPeerProjectionParityFrames:visibleAgreement,ownSceneFramesWithoutPeer:ownOnlySceneFrames,sameActualSlotBothViewpoints:projectionCrossChecks,liveExact:P.stats.liveExact};fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary));
