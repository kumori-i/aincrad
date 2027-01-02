// A tentative purpose belongs to the individual and begins only after an
// actual selected source operation and observed output. Unknown visibility
// is not disappearance, and a desired future action is never dispatched
// by this memory. It waits for an actually offered native custody action.
export const POSSESSION_INTENT_RULES=Object.freeze({maxAgeSeconds:60,nearTie:1.5,minBodyTargets:2,maxOptions:64});
const R=POSSESSION_INTENT_RULES,K=['actor','session','epoch','scene'],match=(s,e)=>e&&K.every(k=>s[k]===e[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,f=Number.isFinite,time=x=>f(x)&&x>=0,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
function benefit(s,body,cue,needs,events,at){
 const prior=body.filter(r=>match(s,r)&&r.outputCue===cue&&time(r.recognizedAt)&&r.recognizedAt<at);
 if(prior.some(r=>r.effect==='discomfort'||r.pain!=='none'))return [];
 return needs.filter(n=>new Set(prior.filter(r=>events.includes(r.recognitionEvent)&&r.effect==='sustained'&&r.pain==='none'&&r[n]==='easing'&&str(r.outputTarget)).map(r=>r.outputTarget)).size>=R.minBodyTargets);
}
export function createPrivatePossessionIntent(sx,attest){
 if(!valid(sx)||typeof attest!=='function')throw TypeError('private possession intent scope');
 const s=structuredClone(sx);let intent=null,closed=false;
 function form(offer,raw,body){
  if(closed||!offer||!match(s,offer)||!time(offer.at)||!offer.plan||!Array.isArray(body))return no('invalid-offer');
  if(intent&&offer.at<=intent.deadline)return no('existing-pending-purpose');
  const p=offer.plan;
  if(p.conditional!==true||p.adverse||p.unambiguousState!==true||!str(p.target)||!str(p.motor)||!str(p.outputCue)||p.outputState!=='loose'||!str(p.suffix?.motor)||!Number.isSafeInteger(p.suffix.distinct)||p.suffix.distinct<R.minBodyTargets||p.suffix.unchangedDistinct!==0||!Array.isArray(p.bodyRelevance)||!p.bodyRelevance.length||!p.bodyRelevance.every(r=>r&&str(r.need)&&Array.isArray(r.events)&&r.events.length))return no('unsupported-pending-custody');
  let e;try{e=attest(s,raw)}catch{return no('unattested')}
  if(!match(s,e)||e.kind!=='source-effect'||e.target!==p.target||e.motor!==p.motor||e.startedAt!==offer.at||!time(e.endedAt)||e.endedAt<=e.startedAt||!f(e.paid)||e.paid<=0||!str(e.event))return no('unverified-selected-source');
  if(e.state==='unchanged'||e.outputCue!==p.outputCue||!str(e.output))return no('observed-source-expectation-not-met');
  if(e.state==='held')return no('actual-output-already-held');
  if(e.state!=='loose')return no('unverified-loose-output');
  const needs=p.bodyRelevance.map(x=>x.need),events=p.bodyRelevance.flatMap(x=>x.events),supported=benefit(s,body,e.outputCue,needs,events,e.startedAt);
  if(!supported.length)return no('previous-own-purpose-unverified');
  intent={...s,source:e.target,sourceEvent:e.event,formedAt:e.endedAt,output:e.output,outputCue:e.outputCue,motor:p.suffix.motor,needs:supported,bodyEvents:events,deadline:e.endedAt+R.maxAgeSeconds};
  return no('retained-tentative-possession-intent',{intent:structuredClone(intent)});
 }
 function read(q){
  if(closed||!match(s,q)||!time(q.at)||!Array.isArray(q.options)||q.options.length>R.maxOptions||!Array.isArray(q.needs)||!Array.isArray(q.bodyEvidence)||typeof q.bodySafe!=='boolean'||typeof q.protectedRank!=='boolean'||typeof q.knownBase!=='boolean')return no('invalid-query');
  if(!intent)return no('no-pending-possession');
  if(q.at<=intent.formedAt)return no('not-yet-observed');
  if(q.at>intent.deadline){intent=null;return no('intent-expired')}
  const still=benefit(s,q.bodyEvidence,intent.outputCue,intent.needs.filter(n=>q.needs.includes(n)),intent.bodyEvents,q.at);
  if(!still.length)return no('current-purpose-not-supported');
  if(!q.bodySafe||q.protectedRank||q.knownBase)return no('native-priority');
  const b=q.options[0];if(!b||!str(b.target)||!str(b.motor)||!f(b.score)||b.admissible!==true)return no('invalid-native-base');
  const currentRelevant=q.bodyEvidence.filter(r=>match(s,r)&&r.outputCue===b.cue&&r.recognizedAt<q.at&&r.effect==='sustained'&&r.pain==='none'&&q.needs.some(n=>r[n]==='easing'));
  if(b.target===intent.output&&b.motor===intent.motor)return no('ordinary-already-pursues-custody',{intent:structuredClone(intent)});
  if(new Set(currentRelevant.map(r=>r.outputTarget)).size>=R.minBodyTargets)return no('preserve-current-relevant-material');
  for(let i=1;i<q.options.length;i++){
   const o=q.options[i];if(!o||o.target!==intent.output||o.cue!==intent.outputCue||o.motor!==intent.motor||o.admissible!==true||o.currentlyVisible!==true||o.held!==false||o.peerHeld!==false||!f(o.score)||b.target===o.target||!(b.score>o.score&&b.score-o.score<R.nearTie))continue;
   return no('eligible-retained-possession-followup',{index:i,intent:structuredClone(intent),need:still});
  }
  return no('no-current-admitted-possession-followup');
 }
 function observe(raw){
  if(closed||!intent)return no('no-pending-possession');let e;try{e=attest(s,raw)}catch{return no('unattested')}
  if(!match(s,e)||e.target!==intent.output||e.startedAt<intent.formedAt||!time(e.endedAt)||e.endedAt<=e.startedAt||!f(e.paid)||e.paid<=0||!str(e.event))return no('unrelated-outcome');
  if(e.startedAt>intent.deadline){intent=null;return no('intent-expired')}
  if(e.kind==='custody-effect'&&e.state==='held'&&e.output===intent.output&&e.outputCue===intent.outputCue){const previous=intent;intent=null;return no('possession-confirmed',{intent:structuredClone(previous),event:e.event,paid:e.paid,completedAt:e.endedAt})}
  if(e.kind==='source-effect'&&(e.motor===intent.motor||e.state!=='unchanged')){const previous=intent;intent=null;return no('observed-followup-not-confirmed',{intent:structuredClone(previous),event:e.event})}
  return no('unrelated-outcome');
 }
 return Object.freeze({form,read,observe,inspect:()=>intent?structuredClone(intent):null,close(){closed=true;intent=null}});
}
