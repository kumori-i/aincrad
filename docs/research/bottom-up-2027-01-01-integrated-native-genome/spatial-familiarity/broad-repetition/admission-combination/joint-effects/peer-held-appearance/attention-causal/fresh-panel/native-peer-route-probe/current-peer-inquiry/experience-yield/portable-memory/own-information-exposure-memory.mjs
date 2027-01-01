// Environment-neutral prediction of personally witnessed information after
// own paid inquiry/exposure. "No witnessed information" is a sensory result,
// never a judgment about a source or reward. Only complete, comparable
// exposure windows change the numeric estimate. No motor, category, peer
// knowledge, outcome labels, hidden future or action authority.
export const INFORMATION_EXPOSURE_RULES=Object.freeze({contextLimit:64,retainedTrials:64,eventLimit:128});
const R=INFORMATION_EXPOSURE_RULES,K=['actor','session','epoch','scene'];
const str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch),match=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),scopeOf=s=>Object.fromEntries(K.map(k=>[k,s[k]]));
const no=reason=>({reason,authority:false});
function fresh(){return {complete:0,witnessed:0,notVisible:0,visibleNoChange:0,incomplete:0,partialWitnessed:0,paidSeconds:0,lastRecognizedTick:null};}
function summary(x){const n=x.complete;return {...x,probability:n?(x.witnessed+1)/(n+2):null,support:n,uncertain:true,authority:false};}
export function createOwnInformationExposureMemory(scope,attestTrial,attestEvent){
 if(!valid(scope)||typeof attestTrial!=='function'||typeof attestEvent!=='function')throw new TypeError('invalid private information exposure scope');
 const s=Object.freeze(scopeOf(scope)),slots=new Map(),history=[],events=new Set();let lastTick=-1,closed=false,saturated=false;
 const slotKey=(source,context,windowTicks)=>JSON.stringify([source,context,windowTicks]);
 function receive(evidence){
  if(closed)return no('closed');const r=attestTrial(s,evidence);
  if(!r||!same(r,evidence)||!match(s,r)||r.authority!==false||r.provenance!=='own-paid-information-exposure'||!str(r.id)||!str(r.source)||!str(r.context)||!stamp(r.decisionTick)||!stamp(r.endTick)||!stamp(r.recognizedTick)||!stamp(r.windowTicks)||r.windowTicks<1||r.decisionTick>=r.endTick||r.endTick>=r.recognizedTick||r.recognizedTick>r.endTick+r.windowTicks||r.recognizedTick<=lastTick||r.endTick<lastTick||!Number.isFinite(r.paidSeconds)||r.paidSeconds<=0||!Number.isFinite(r.workUnits)||r.workUnits<=0||typeof r.windowComplete!=='boolean'||!['not-visible','some-visible','unknown'].includes(r.visibility)||!Array.isArray(r.observed)||r.observed.length>R.eventLimit)return no('unverified-or-foreign-trial');
  if(r.windowComplete&&(r.recognizedTick!==r.endTick+r.windowTicks||r.visibility==='unknown'))return no('incomplete-window');
  if(history.some(x=>x.id===r.id)||r.observed.length&&r.visibility!=='some-visible'||new Set(r.observed.map(x=>x.id)).size!==r.observed.length)return no('duplicate-or-inconsistent-evidence');
  const witnessed=[];
  for(const event of r.observed){
   const w=attestEvent(s,event);
   if(!w||!same(w,event)||!match(s,w)||w.source!==r.source||!str(w.id)||!stamp(w.t)||w.t<r.endTick||w.t>=r.recognizedTick||w.provenance!=='personally-witnessed-change'||w.uncertain!==true||w.authority!==false||events.has(w.id))return no('unverified-or-reused-observation');
   witnessed.push(w);
  }
  const k=slotKey(r.source,r.context,r.windowTicks);
  if(!slots.has(k)&&slots.size>=R.contextLimit){saturated=true;return no('capacity');}
  const x=slots.get(k)??{source:r.source,context:r.context,windowTicks:r.windowTicks,...fresh()};
  // No denominator inflation from truncation, sleep, scene loss or
  // partial observations; preserve these separately as evidence of gaps.
  if(r.windowComplete){x.complete++;if(witnessed.length)x.witnessed++;else if(r.visibility==='not-visible')x.notVisible++;else x.visibleNoChange++;}
  else{x.incomplete++;if(witnessed.length)x.partialWitnessed++;}
  x.paidSeconds+=r.paidSeconds;x.lastRecognizedTick=r.recognizedTick;slots.set(k,x);lastTick=r.recognizedTick;
  const row={id:r.id,source:r.source,context:r.context,windowTicks:r.windowTicks,recognizedTick:r.recognizedTick,complete:r.windowComplete,witnessed:witnessed.length>0,visibility:r.visibility,events:witnessed.map(w=>w.id)};
  history.push(row);for(const w of witnessed)events.add(w.id);
  if(history.length>R.retainedTrials){const retired=history.shift();for(const id of retired.events)events.delete(id);}
  return {reason:'retained-own-exposure',authority:false,record:structuredClone(row),expectation:summary(x)};
 }
 function recall(q){
  if(closed||!match(s,q)||!str(q.source)||!str(q.context)||!stamp(q.windowTicks)||q.windowTicks<1||!stamp(q.t)||q.t<=lastTick)return no('scope-or-nonprospective-query');
  const exact=slots.get(slotKey(q.source,q.context,q.windowTicks))??null,groups=[...slots.values()].filter(x=>x.context===q.context&&x.windowTicks===q.windowTicks),pool=fresh();
  for(const x of groups){for(const k of ['complete','witnessed','notVisible','visibleNoChange','incomplete','partialWitnessed','paidSeconds'])pool[k]+=x[k];pool.lastRecognizedTick=Math.max(pool.lastRecognizedTick??-1,x.lastRecognizedTick);}
  return {reason:exact?.complete?'own-source-estimate':pool.complete?'own-comparable-context-estimate':'no-complete-own-exposure',authority:false,source:exact?summary(exact):null,context:summary(pool),saturated};
 }
 return Object.freeze({receive,recall,inspect:()=>structuredClone({scope:s,slots:[...slots.values()].map(summary),history,saturated}),close(){closed=true;slots.clear();history.length=0;events.clear();}});
}
