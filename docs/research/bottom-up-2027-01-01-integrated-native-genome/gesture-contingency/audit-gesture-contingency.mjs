import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createSocialContingencyMemory} from './social-contingency-memory.mjs';import {validatePaidReceipt} from './paid-receipt.mjs';
const key=JSON.stringify,eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,near=(x,y)=>Math.abs(x-y)<=1e-8;let checks=0;
const out=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.needArm,'withheld');eq(d.sampleArm,'multi');eq(d.plannedSeconds,1440);
 const counts={},frames=new Map(d.frames.map(x=>[key([x.actor,x.t]),x])),motorTicks=new Map(d.gestureMotorTicks.map(x=>[key([x.actor,x.t]),x])),tokens=new Map(),rowsByActor={},byToken=new Map();
 for(const x of d.rows){const k=key([x.actorId,x.row.token]);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(x);(rowsByActor[x.actorId]??=[]).push(x);}
 const motors=[],physical={};
 for(const dec of d.decisions.filter(x=>x.action?.type==='free_hand')){
  const rs=d.rows.filter(x=>x.actorId===dec.actor&&x.t===dec.t&&x.row.kind==='request'&&x.row.token.epoch===dec.epoch);
  if(rs.length!==1){inc(counts,'own-neutral-request-unresolved');continue;}
  const r=rs[0],group=byToken.get(key([dec.actor,r.row.token])),dispatch=group.find(x=>x.row.kind==='dispatch-return'),end=group.find(x=>x.row.kind==='completion');
  if(!dispatch){inc(counts,'own-neutral-dispatch-unresolved');continue;}
  if(dispatch.row.admitted)eq(dispatch.row.normalizedRequest,dec.action);
  if(end)eq(end.row.request,dec.action);
  const paid=!!(dispatch.row.admitted&&!dispatch.row.threw&&end?.row.result?.durationSeconds>0);
  const ownTick=d.gestureMotorTicks.filter(x=>x.actor===dec.actor&&x.epoch===dec.epoch&&x.t>=dec.t&&x.t<=(end?.t??d.plannedSeconds*60));
  if(end?.row.result?.code==='FREE_HAND_MOVED'){ok(paid&&end.row.result.durationSeconds>=1.8-1e-7);ok(ownTick.some(x=>x.after?.geometry));}
  const w={actor:dec.actor,epoch:dec.epoch,t:dec.t,at:dec.at,token:r.row.token,admitted:dispatch.row.admitted,paid,code:end?.row.result?.code??null,success:end?.row.result?.ok??null,duration:end?.row.result?.durationSeconds??0,endTick:end?.t??null,endAt:end?.row.end?.at??null,ownPoseTicks:ownTick.filter(x=>x.after?.geometry).length,priorPoseTicks:ownTick.filter(x=>x.before?.geometry).length,first:ownTick[0]??null,last:ownTick.at(-1)??null,peerVisibleSamples:[]};
  if(paid)inc(counts,'own-neutral-paid');if(w.success)inc(counts,'own-neutral-completed');motors.push(w);
 }
 eq(d.gestureFrames.length,d.frames.length);
 const models=new Map(),scopes=new Map(),generation={},pointers={},events=[],resolved=[],censor={},actorCounts={},sessionEnds=[];
 const scopeAt=f=>{
  const rows=rowsByActor[f.actor]??[];let i=pointers[f.actor]??0,old=tokens.get(f.actor);
  while(i<rows.length&&rows[i].t<=f.t){const r=rows[i++];if(r.row.kind==='request')old=r.row.token;}
  pointers[f.actor]=i;if(old){tokens.set(f.actor,old);if(old.epoch===f.epoch)return {actor:f.actor,session:old.session,epoch:f.epoch,scene:f.scene};}return null;
 };
 for(const f of d.gestureFrames){
  const fm=frames.get(key([f.actor,f.t]));ok(fm);eq(fm.at,f.at);eq(fm.epoch,f.epoch);eq(fm.scene,f.scene);eq(fm.position,f.position);eq(fm.awake,f.awake);eq(fm.peer?.id??null,f.peer);eq(fm.ownMotor,f.ownMotor);eq(fm.peerMotor,f.peerMotor);eq(f.gesture.at,f.at);
  const ac=actorCounts[f.actor]??(actorCounts[f.actor]={});inc(ac,'gesture:'+f.gesture.visibility);
  if(f.gesture.visibility!=='unknown'){ok(fm.peer&&near(f.gesture.peer.dx,fm.peer.position.x-f.position.x)&&near(f.gesture.peer.dy,fm.peer.position.y-f.position.y));}
  if(f.gesture.self.freeHandPose){
   const own=motorTicks.get(key([f.actor,f.t]))?.after;ok(own?.geometry&&own.active);const q=f.gesture.self.freeHandPose,g=own.geometry;
   ok(near(q.origin.dx,g.origin.x-f.position.x)&&near(q.origin.dy,g.origin.y-f.position.y)&&near(q.tip.dx,g.tip.x-f.position.x)&&near(q.tip.dy,g.tip.y-f.position.y)&&near(q.progress,g.progress));inc(ac,'own-neutral-public-pose');
  }
  if(f.peer&&f.gesture.visibility==='pose'){
   const peer=motorTicks.get(key([f.peer,f.t]))?.after,g=peer?.geometry,q=f.gesture.pose;
   if(g&&near(q.origin.dx,g.origin.x-f.position.x)&&near(q.origin.dy,g.origin.y-f.position.y)&&near(q.tip.dx,g.tip.x-f.position.x)&&near(q.tip.dy,g.tip.y-f.position.y)&&near(q.progress,g.progress)){
    inc(ac,'peer-neutral-public-pose');const r=motors.find(x=>x.actor===f.peer&&x.epoch===peer.epoch&&x.t<=f.t&&(x.endTick===null||f.t<=x.endTick));
    ok(r?.paid||r?.endTick===null);r?.peerVisibleSamples.push({observer:f.actor,t:f.t,at:f.at,progress:q.progress});
   }
  }
  const scope=scopeAt(f);if(!scope){inc(ac,'scope-unavailable');continue;}
  const k=key(scope),old=scopes.get(f.actor);
  if(old&&old!==k){const prior=models.get(old);sessionEnds.push({scope:old,stats:prior.stats()});const z=prior.close();if(z)inc(censor,z.reason);models.delete(old);}
  scopes.set(f.actor,k);if(!models.has(k)){models.set(k,createSocialContingencyMemory(scope));generation[f.actor]=(generation[f.actor]??0)+1;}
  const es=models.get(k).observe({...f,session:scope.session});
  for(const e of es){
   eq(e.authority,false);
   if(e.reason==='anchor'){events.push({kind:'anchor',anchor:e.anchor});inc(ac,'anchor:'+e.anchor.kind);}
   else if(e.reason==='resolved'){resolved.push({...e.record,generation:generation[f.actor]});inc(ac,'resolved:'+e.record.kind+':'+String(e.record.onset));}
   else if(['unknown-peer','gap-or-peer','new-own-work','scope-or-unawake','malformed'].includes(e.reason)&&e.anchor){inc(censor,e.reason);events.push({kind:'censored',...e});}
  }
 }
 for(const [scope,model]of models){sessionEnds.push({scope,stats:model.stats()});const e=model.close();if(e)inc(censor,e.reason);}
 const score={all:{n:0,conditional:0,prior:0},kinds:{}};
 for(const r of resolved){
  const prior=resolved.filter(x=>x.actor===r.actor&&x.session===r.session&&x.epoch===r.epoch&&x.scene===r.scene&&x.generation===r.generation&&x.endTick<r.t).slice(-96).filter(x=>x.band===r.band);
  // Earlier episodes may resolve at the exact new anchor tick, but the
  // current memory does not issue an anchor from a peer-pose resolution.
  // Check every reported support against the appropriate earlier prefix.
  const p=prior.filter(x=>x.kind===r.kind);
  const sameTick=resolved.filter(x=>x.actor===r.actor&&x.session===r.session&&x.epoch===r.epoch&&x.scene===r.scene&&x.generation===r.generation&&x.endTick===r.t);
  if(!sameTick.length){eq(r.conditional.n,p.length);eq(r.prior.n,prior.length);}
  if(r.supported){ok(r.conditional.n>=3&&r.prior.n-r.conditional.n>=3);const s=score.kinds[r.kind]??(score.kinds[r.kind]={n:0,conditional:0,prior:0});for(const q of [s,score.all]){q.n++;q.conditional+=(r.conditional.p-Number(r.onset))**2;q.prior+=(r.prior.p-Number(r.onset))**2;}}
  if(r.kind==='neutral-pose'){
   const m=motors.find(x=>x.actor===r.actor&&x.epoch===r.epoch&&x.t<=r.t&&(x.endTick===null||r.t<=x.endTick));inc(physical,m?.paid?'neutral-paid-terminal':'neutral-terminal-unknown'); 
  }else if(r.kind==='contact-pose'){
   const c=d.contacts.find(x=>x.actorId===r.actor&&x.t<=r.t&&x.endTick>=r.t&&x.completion.token.epoch===r.epoch);const p=c?validatePaidReceipt(r.actor,c):null;inc(physical,p?.ok?'contact-paid-terminal':'contact-terminal-unknown');
  }
 }
 // The sensor-only pilot is not a matched behavioral intervention;
 // scope-local predictions and independently paid exposure are descriptive.
 out.push({seed:d.site.ecologySeed,seconds:d.seconds,counts,actorCounts,censor,physical,score,freeHandObserver:d.freeHandObserver,motors,sessionEnds,resolvedHash:createHash('sha256').update(key(resolved)).digest('hex'),eventsHash:createHash('sha256').update(key(events)).digest('hex'),supportedExamples:resolved.filter(r=>r.supported).slice(0,20)});
 console.log(JSON.stringify({seed:d.site.ecologySeed,counts,actorCounts,censor,physical,score,motors:motors.map(x=>({actor:x.actor,t:x.t,code:x.code,paid:x.paid,peerVisible:x.peerVisibleSamples.length})),freeHandObserver:d.freeHandObserver}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out,interpretation:'private temporal associations after personally sensed neutral or contact pose versus quiet; unknown/censored windows excluded. No causal action or semantic communication inferred'},null,2)+'\n');
