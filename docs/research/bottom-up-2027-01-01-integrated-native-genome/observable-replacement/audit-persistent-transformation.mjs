import fs from 'node:fs';import a from 'node:assert/strict';import {createPersistentObservedReplacementMemory as createObservedReplacementMemory} from './persistent-observed-replacement.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const d=JSON.parse(fs.readFileSync(process.argv[2])),key=JSON.stringify,same=(x,y)=>key(x)===key(y),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,counts={};let checks=0;
const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.needArm,'withheld');eq(d.sampleArm,'multi');ok([900,1440].includes(d.plannedSeconds));eq(d.localObjectFrames.length,d.frames.length);
const frames=new Map(d.frames.map(f=>[key([f.actor,f.t]),f])),tokens={},pointers={},rowsByActor={},byToken=new Map();
for(const x of d.rows){(rowsByActor[x.actorId]??=[]).push(x);const k=key([x.actorId,x.row.token]);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(x);}
const scopeAt=f=>{const rows=rowsByActor[f.actor]??[];let i=pointers[f.actor]??0,r=tokens[f.actor];while(i<rows.length&&rows[i].t<=f.t){const z=rows[i++];if(z.row.kind==='request')r=z.row.token;}pointers[f.actor]=i;if(r){tokens[f.actor]=r;if(r.epoch===f.epoch)return {actor:f.actor,session:r.session,epoch:f.epoch,scene:f.scene};}return null;};
// The adjudication stream deliberately stays out of model inputs.
// Scope-local actual body chain attestation is separately exact.
function ownChain(r){
 const c=d.contacts.find(z=>z.actorId===r.actor&&z.completion?.eventId===r.firstEvent&&z.completion.token.session===r.session&&z.completion.token.epoch===r.epoch);
 const p=c?classifyTypedOutcome(r.actor,c):null,output=p?.effect==='material-detached'?p.evidence.successor:p?.effect==='custody-acquired'?p.evidence.sourceAfter:null;
 if(!p?.ok||p.eventId!==r.firstEvent||p.request.type!==r.firstMotor||p.request.targetId!==r.sourceTarget||cue(p.evidence.sourceBefore)!==r.sourceCue||output?.id!==r.outputTarget||cue(output)!==r.outputCue||p.clock.endedAt!==r.acquiredAt)return null;
 const end=d.rows.find(z=>z.actorId===r.actor&&z.row.kind==='completion'&&z.row.eventId===r.secondEvent&&z.row.token.session===r.session&&z.row.token.epoch===r.epoch);
 const rr=end?byToken.get(key([r.actor,end.row.token])):null,rq=rr?.find(z=>z.row.kind==='request'),di=rr?.find(z=>z.row.kind==='dispatch-return');
 if(!rq||!di?.row.admitted||di.row.threw||!end?.row.result?.ok||end.row.result.code!=='SWALLOWED'||end.row.result.durationSeconds<=0||end.row.request.type!==r.secondMotor||end.row.request.targetId!==r.outputTarget||!same(di.row.normalizedRequest,end.row.request)||end.row.result.ingestionId!==r.ingestionId||end.row.end.at!==r.sampledAt)return null;
 const tr=d.digestiveTransfers.filter(z=>z.t===end.t&&z.event.actorId===r.actor&&z.event.target===r.outputTarget&&z.event.ingestion?.ingestionId===r.ingestionId&&z.event.ingestion.ok&&z.event.portion.massGrams>0);
 const f=d.authenticBodyFeedback.filter(z=>z.actor===r.actor&&z.epoch===r.epoch&&z.authentic&&z.feedback.id===r.feedbackId&&z.feedback.ingestionId===r.ingestionId&&z.feedback.actionId===r.secondEvent&&z.feedback.at===r.recognizedAt&&z.feedback.effect===r.effect&&z.feedback.hunger===r.hunger&&z.feedback.energy===r.energy&&z.feedback.thirst===r.thirst&&z.feedback.pain===r.pain);
 return tr.length===1&&f.length===1?r:null;
}
const models=new Map(),scopes=new Map(),anchorHistory=new Map(),observations=[],links=[],stats=[],potentialQueries=[];
function slot(scope){
 const k=key(scope),old=scopes.get(scope.actor);if(old&&old!==k){stats.push({scope:old,stats:models.get(old).model.stats()});models.get(old).model.close();models.delete(old);}
 scopes.set(scope.actor,k);if(!models.has(k)){let permit=null;const model=createObservedReplacementMemory(scope,(actor,r)=>actor===scope.actor&&r===permit?r:null);models.set(k,{model,link(r){permit=r;try{return model.linkOwnBody(r);}finally{permit=null;}}});}return models.get(k);
}
const events=[...d.localObjectFrames.map(x=>({t:x.t,kind:'frame',x})),...d.chainReceipts.map(x=>({t:x.t,kind:'body',x:x.record}))].sort((x,y)=>x.t-y.t||(x.kind==='frame'?-1:1));
for(const {kind,x,t} of events){
 if(kind==='frame'){
  const f=frames.get(key([x.actor,x.t]));ok(f);eq(f.at,x.at);eq(f.epoch,x.epoch);eq(f.scene,x.scene);eq(f.position,x.position);eq(f.awake,x.awake);
  if(f.peer)eq(f.objects,x.objects);else if(x.awake&&x.objects.length)inc(counts,'newly-observed-without-peer-samples');
  const hk=key([x.actor,x.epoch,x.scene]),past=anchorHistory.get(hk)??[],known=new Map(past.flatMap(f=>f.objects.map(o=>[o.id,o.position])));
  for(const anchor of x.seenAnchors){ok(known.has(anchor.id));eq(anchor.position,known.get(anchor.id));}
  past.push(x);if(past.length>4)past.shift();anchorHistory.set(hk,past);
  const scope=scopeAt(x);if(!scope)continue;
  const model=slot(scope).model,r=model.receive({...x,session:scope.session});
  for(const z of r){eq(z.authority,false);inc(counts,z.reason);if(z.reason==='tentative-replacement'){
   const p=z.record,possible=d.hostTransforms.filter(h=>h.source===p.source&&h.t>p.priorTick&&h.t<=p.noticedTick&&h.scene===p.scene);
   const actual=possible.filter(h=>h.confirmed&&h.successor===p.successor);
   const contradicted=possible.some(h=>h.confirmed&&h.successor!==p.successor);
   const ownContact=d.contacts.filter(c=>c.actorId===p.actor&&c.completion.token.session===p.session&&c.completion.token.epoch===p.epoch&&c.request.targetId===p.source&&c.t<=p.noticedTick&&c.endTick>=p.priorTick).map(c=>({action:c.request.type,t:c.t,endTick:c.endTick,result:c.completion.result}));
   observations.push({record:p,offlineHostTruth:actual.length===1?'exact-confirmed-host-replacement':contradicted?'different-host-successor':'no-confirmed-host-pair',host:possible,ownAdjacentContact:ownContact});
  }}
 }else{
  const scope={actor:x.actor,session:x.session,epoch:x.epoch,scene:x.scene},k=key(scope),z=models.get(k);if(!z||!z.model.inspect().records.some(r=>r.successor===x.sourceTarget&&r.confirmedAt<x.acquiredAt))continue;
  const r=ownChain(x);if(!r){inc(counts,'own-body-link-unattested');continue;}
  checks++;const l=z.link(r);if(l){eq(l.authority,false);inc(counts,'owned-later-body-link');links.push(l);const q=z.model.query({...scope,sourceCue:l.sourceCue,at:l.recognizedAt+1e-7});potentialQueries.push({scope,t,result:q});}
 }
}
for(const [scope,z]of models){stats.push({scope,stats:z.model.stats()});z.model.close();}
const actualDeaths=d.hostTransforms.filter(h=>h.confirmed),coverage=[];
for(const h of actualDeaths)for(const actor of d.final.map(n=>n.id)){
 const before=d.localObjectFrames.findLast(x=>x.actor===actor&&x.scene===h.scene&&x.t<h.t&&x.t>=h.t-15);
 const after=d.localObjectFrames.find(x=>x.actor===actor&&x.scene===h.scene&&x.t>=h.t&&x.t<h.t+15);
 const beforeSeen=before?.objects.some(o=>o.id===h.source)??false,afterSeen=after?.objects.some(o=>o.id===h.successor)??false;
 coverage.push({actor,t:h.t,source:h.source,successor:h.successor,beforeSeen,afterSeen,both:beforeSeen&&afterSeen,recognized:observations.some(x=>x.record.actor===actor&&x.record.source===h.source&&x.record.successor===h.successor&&x.offlineHostTruth==='exact-confirmed-host-replacement')});
}
fs.writeFileSync(process.argv[3],JSON.stringify({checks,memoryMode:'persistent-visible-identity-with-monotone-observed-quantity',seed:d.site.ecologySeed,authority:false,counts,hostTransforms:d.hostTransforms,coverage,observations,links,potentialQueries,stats,interpretation:'tentative actor-local visible replacement, independently adjudicated natural host identity change, later exact personal sampled body evidence separate; no species/food law or causal hunting inference'},null,2)+'\n');
console.log(JSON.stringify({checks,seed:d.site.ecologySeed,counts,hostTransforms:d.hostTransforms,coverage,observations:observations.map(x=>({actor:x.record.actor,source:x.record.source,successor:x.record.successor,truth:x.offlineHostTruth})),links,potentialQueries}));
