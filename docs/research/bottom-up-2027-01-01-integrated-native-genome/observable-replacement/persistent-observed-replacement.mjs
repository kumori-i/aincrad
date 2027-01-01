import {createVisualIdentityMotionMemory} from './visual-identity-motion.mjs';
// A private, tentative visual hypothesis of a physical identity change.
// Observed disappearance and nearby persistent appearance can suggest
// continuity but are not proof of a cause, species, food, death or action.
// Own later physical/body experience is linked separately; no action authority.
export const REPLACEMENT_RULES=Object.freeze({frameStep:15,history:3,confirmationFrames:2,maxObserverStep:40,maxReplacementDistance:24,minReplacementDistance:4,visibleMargin:80,visionRadius:400,limit:64,minDistinct:2});
const R=REPLACEMENT_RULES,keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,scopeOk=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,x)=>x&&keys.every(k=>s[k]===x[k]),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),samePoint=(a,b)=>point(a)&&point(b)&&a.x===b.x&&a.y===b.y,dup=xs=>new Set(xs).size!==xs.length;
const cue=o=>o?.appearance&&['shape','color','texture'].every(k=>str(o.appearance[k]))?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
const validObject=(s,o)=>str(o?.id)&&o.scene===s.scene&&point(o.position)&&!!cue(o)&&str(o.motion)&&Number.isFinite(o.count)&&o.count>=0;
const directMotion=o=>['moving','still with slow breathing'].includes(o.motion);
const anchorSeen=(f,id,p)=>f.seenAnchors.some(x=>x.id===id&&samePoint(x.position,p));
const no=reason=>({reason,authority:false});
export function createPersistentObservedReplacementMemory(scope,attestOwnBody){
 if(!scopeOk(scope)||typeof attestOwnBody!=='function')throw new TypeError('invalid private visual replacement scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]]))),identityMotion=createVisualIdentityMotionMemory(s);
 let history=[],pending=[],records=[],links=[],lastTick=-1,closed=false;const counts={};const note=k=>counts[k]=(counts[k]??0)+1;
 function reset(reason,t){const z=pending.map(x=>({reason,authority:false,t,source:x.source,successor:x.successor}));for(const x of pending)note('censored:'+reason);pending=[];history=[];identityMotion.invalidate();return z;}
 function receive(f){
  if(closed||!match(s,f)||!Number.isSafeInteger(f.t)||f.t<0||!Number.isFinite(f.at)||f.at<0)return [no('scope-or-clock')];
  if(f.t<=lastTick)return [no('nonmonotone')];lastTick=f.t;
  if(!f.awake||!point(f.position)||!Array.isArray(f.objects)||f.objects.length>=96||!f.objects.every(x=>validObject(s,x))||dup(f.objects.map(x=>x.id))||!Array.isArray(f.seenAnchors)||!f.seenAnchors.every(x=>str(x.id)&&point(x.position))||dup(f.seenAnchors.map(x=>x.id))){const z=reset('unobserved-or-ambiguous-frame',f.t);return z.length?z:[no('unobserved-or-ambiguous-frame')];}
  const events=[],previous=history.at(-1);
  if(previous&&(f.t-previous.t!==R.frameStep||f.at<=previous.at||dist(f.position,previous.position)>R.maxObserverStep))events.push(...reset('visibility-gap-or-observer-step',f.t));
  const observed=identityMotion.receive(f),motionWitnesses=new Map(observed.previous.map(r=>[r.id,r]));
  // Check earlier candidate over two subsequent exact visual samples;
  // the removed identity must remain absent while its learned last
  // observed position is actually visible to this actor.
  const keep=[];
  for(const p of pending){
   const next=f.objects.find(x=>x.id===p.successor);
   if(f.objects.some(x=>x.id===p.source)||!anchorSeen(f,p.source,p.sourcePosition)||!next||cue(next)!==p.successorCue||next.motion!=='still'||next.count<=0||next.count>p.lastCount||!samePoint(next.position,p.successorPosition)){
    note('censored:source-returned-or-successor-changed');events.push({reason:'source-returned-or-successor-changed',authority:false,t:f.t,source:p.source,successor:p.successor});continue;
   }
   p.confirmations++;p.lastCount=next.count;p.observedCounts.push(next.count);
   if(p.confirmations<R.confirmationFrames){keep.push(p);continue;}
   const q={...p,confirmedTick:f.t,confirmedAt:f.at,provenance:'observed-temporal-replacement',uncertain:true,authority:false};
   records.push(q);if(records.length>R.limit)records.shift();note('tentative-replacement');events.push({reason:'tentative-replacement',authority:false,record:structuredClone(q)});
  }
  pending=keep;
  if(history.length>=R.history){
   const recent=history.slice(-R.history),before=recent.at(-1),byId=new Map(f.objects.map(x=>[x.id,x]));
   const oldIds=new Set(recent.flatMap(x=>x.objects.map(o=>o.id)));
   const gone=before.objects.filter(x=>!byId.has(x.id));
   const born=f.objects.filter(x=>!oldIds.has(x.id)&&x.motion==='still'&&x.count>0);
   const candidates=[];
   for(const src of gone){
    if(dist(f.position,src.position)>R.visionRadius-R.visibleMargin||!anchorSeen(f,src.id,src.position)){note('absent-source-anchor-not-visible');continue;}
    const track=recent.map(x=>x.objects.find(o=>o.id===src.id));
    const motionWitness=motionWitnesses.get(src.id);
    // New capability is identity continuity, not a longer arbitrary
    // immediate-motion timeout. Every sample since the same observed
    // motion must be personally visible, scoped and cue-consistent.
    if(track.some(x=>!x||cue(x)!==cue(src)||x.count<=0)||!motionWitness?.lastMotion||motionWitness.cue!==cue(src)||motionWitness.lastTick!==before.t||motionWitness.samples<R.history||motionWitness.lastMotion.t>before.t){note('no-continuously-visible-motion-witness');continue;}
    const steps=track.slice(1).map((x,i)=>dist(x.position,track[i].position));
    const allowed=Math.min(R.maxReplacementDistance,Math.max(R.minReplacementDistance,2*Math.max(0,...steps)));
    const xs=born.filter(x=>dist(x.position,src.position)<=allowed);
    if(xs.length!==1){note(xs.length?'ambiguous-new-object':'no-near-new-object');continue;}
    const otherGone=gone.some(x=>x.id!==src.id&&dist(x.position,xs[0].position)<=R.maxReplacementDistance);
    const otherBorn=born.some(x=>x.id!==xs[0].id&&dist(x.position,src.position)<=R.maxReplacementDistance);
    if(otherGone||otherBorn){note('competing-nearby-change');continue;}
    candidates.push({src,after:xs[0],steps,allowed,motionWitness});
   }
   for(const q of candidates){
    if(candidates.filter(x=>x.after.id===q.after.id).length!==1){note('ambiguous-pair');continue;}
    if(pending.some(x=>x.source===q.src.id||x.successor===q.after.id)||records.some(x=>x.source===q.src.id||x.successor===q.after.id))continue;
    const p={...s,source:q.src.id,sourceCue:cue(q.src),sourcePosition:{...q.src.position},successor:q.after.id,successorCue:cue(q.after),successorPosition:{...q.after.position},successorCount:q.after.count,lastCount:q.after.count,observedCounts:[q.after.count],priorTick:before.t,noticedTick:f.t,noticedAt:f.at,allowedDistance:q.allowed,observedSteps:q.steps,motionWitness:structuredClone(q.motionWitness),confirmations:0};
    pending.push(p);note('candidate-pair');events.push({reason:'candidate-pair',authority:false,record:structuredClone(p)});
   }
  }
  history.push(structuredClone(f));if(history.length>R.history)history.shift();
  return events.length?events:[no('no-new-pair')];
 }
 function linkOwnBody(evidence){
  if(closed)return null;const r=attestOwnBody(s.actor,evidence);
  if(!match(s,r)||!str(r.sourceTarget)||!str(r.sourceCue)||!str(r.outputTarget)||!str(r.outputCue)||!str(r.firstMotor)||!str(r.secondMotor)||!str(r.ingestionId)||!str(r.feedbackId)||!Number.isSafeInteger(r.recognitionEvent)||!Number.isFinite(r.recognizedAt)||!Number.isFinite(r.acquiredAt)||!Number.isFinite(r.sampledAt)||!(r.acquiredAt<r.sampledAt&&r.sampledAt<r.recognizedAt)||r.pain!=='none'||!['sustained','water relief'].includes(r.effect)||![r.hunger,r.energy,r.thirst].some(x=>x==='easing'))return null;
  const p=records.find(x=>x.successor===r.sourceTarget&&x.successorCue===r.sourceCue&&x.confirmedAt<r.acquiredAt);
  if(!p||links.some(x=>x.feedbackId===r.feedbackId))return null;
  const z={...s,observedSource:p.source,sourceCue:p.sourceCue,observedSuccessor:p.successor,successorCue:p.successorCue,observedAt:p.confirmedAt,outputTarget:r.outputTarget,outputCue:r.outputCue,firstMotor:r.firstMotor,secondMotor:r.secondMotor,recognitionEvent:r.recognitionEvent,recognizedAt:r.recognizedAt,ingestionId:r.ingestionId,feedbackId:r.feedbackId,effect:r.effect,hunger:r.hunger,energy:r.energy,thirst:r.thirst,provenance:'tentative-observation-linked-to-own-bodily-experience',uncertain:true,authority:false};
  links.push(z);if(links.length>R.limit)links.shift();note('own-bodily-link');return structuredClone(z);
 }
 function query(q){
  if(closed||!match(s,q)||!str(q.sourceCue)||!Number.isFinite(q.at))return no('scope');
  const earlier=links.filter(x=>x.sourceCue===q.sourceCue&&x.recognizedAt<q.at),groups=new Map();
  for(const r of earlier){if(!groups.has(r.successorCue))groups.set(r.successorCue,[]);groups.get(r.successorCue).push(r);}
  const candidates=[...groups].flatMap(([successorCue,rs])=>{const distinct=[...new Map(rs.map(x=>[x.observedSource,x])).values()];return distinct.length>=R.minDistinct?[{successorCue,links:structuredClone(distinct)}]:[];});
  return {reason:candidates.length===1?'tentative-repeated-linked-transformation':candidates.length?'ambiguous-linked-transformation':'insufficient-own-linked-experience',candidates,authority:false,guaranteed:false};
 }
 return Object.freeze({receive,linkOwnBody,query,inspect:()=>structuredClone({records,links}),stats:()=>({counts:{...counts},retained:records.length,linked:links.length,pending:pending.length,identityMotion:identityMotion.stats()}),close(){closed=true;identityMotion.close();history=[];pending=[];records=[];links=[];}});
}
