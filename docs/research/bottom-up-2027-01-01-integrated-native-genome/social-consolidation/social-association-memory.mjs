// Private concept-level consolidation of repeated perceived social
// associations. No action authority; no imported peer facts. Repetition
// across distinct visible objects (not repeats on one) can retain a
// tentative cue/motor association without relying on an arbitrary TTL.
const keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,validScope=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch),same=(s,r)=>r&&keys.every(k=>s[k]===r[k]),finite=x=>Number.isFinite(x)&&x>=0;
export const SOCIAL_ASSOCIATION_RULES=Object.freeze({associationLimit:64,sourceLimit:64,minimumDistinctSources:2,ownReceiptLimit:64,personalConceptLimit:64});
const R=SOCIAL_ASSOCIATION_RULES;
export function createSocialAssociationMemory(scope,attestObservation,attestOwn){
 if(!validScope(scope)||typeof attestObservation!=='function'||typeof attestOwn!=='function')throw new TypeError('invalid private social association scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));
 let associations=new Map(),own=[],personal=new Map(),personalOverflow=false,lastOwnSequence=-1,seenOwn=new Set(),lastObservation=-1,lastOwn=-1,closed=false;
 const key=(cue,motor)=>JSON.stringify([cue,motor]);
 function observe(evidence){
  if(closed)return null;const r=attestObservation(s.actor,evidence);
  if(!same(s,r)||r.peer===s.actor||!['peer','source','cue','motor'].every(k=>str(r[k]))||r.effect!=='custody-observed'||r.provenance!=='observed-not-experienced'||r.uncertain!==true||!stamp(r.t)||r.t<lastObservation||!finite(r.at)||!stamp(r.ownMotionEvent)||!stamp(r.ownMotionEnd)||r.ownMotionEnd>=r.t||!Array.isArray(r.calibrationEvents)||new Set(r.calibrationEvents).size<2||!r.calibrationEvents.every(stamp)||!r.calibrationEvents.includes(r.ownMotionEvent))return null;
  const k=key(r.cue,r.motor),prev=associations.get(k)??{cue:r.cue,motor:r.motor,sources:[]};
  if(prev.sources.some(x=>x.source===r.source&&x.t===r.t&&x.peer===r.peer))return null;
  const row={source:r.source,peer:r.peer,t:r.t,at:r.at,ownMotionEvent:r.ownMotionEvent};
  const sources=prev.sources.filter(x=>x.source!==r.source);sources.push(row);
  if(sources.length>R.sourceLimit)sources.shift();
  const next={cue:r.cue,motor:r.motor,sources,firstAt:prev.firstAt??r.at,lastAt:r.at,lastTick:r.t};
  associations.delete(k);associations.set(k,next);lastObservation=r.t;
  if(associations.size>R.associationLimit)associations.delete(associations.keys().next().value);
  return structuredClone(next);
 }
 function receiveOwn(evidence){
  if(closed)return null;const r=attestOwn(s.actor,evidence);
  if(!same(s,r)||!['cue','motor','target'].every(k=>str(r[k]))||!stamp(r.event)||!stamp(r.sequence)||!finite(r.at)||r.at<lastOwn||r.sequence<=lastOwnSequence||seenOwn.has(r.event)||!['custody-acquired','material-detached','observed-nondetachment'].includes(r.effect))return null;
  const z={cue:r.cue,motor:r.motor,target:r.target,event:r.event,sequence:r.sequence,at:r.at,effect:r.effect};own.push(z);seenOwn.add(r.event);lastOwn=r.at;lastOwnSequence=r.sequence;
  const k=key(z.cue,z.motor),summary=personal.get(k)??{cue:z.cue,motor:z.motor};
  // Preserve the earliest actual positive and counterevidence at the
  // concept level even when the recent receipt ring forgets its event.
  if(z.effect==='custody-acquired'&&!summary.confirmed)summary.confirmed=z;
  if(z.effect==='observed-nondetachment'&&!summary.contradicted)summary.contradicted=z;
  personal.delete(k);personal.set(k,summary);
  if(personal.size>R.personalConceptLimit){personal.delete(personal.keys().next().value);personalOverflow=true;}
  if(own.length>R.ownReceiptLimit)seenOwn.delete(own.shift().event);
  return structuredClone(z);
 }
 function query(q){
  const no=reason=>({reason,authority:false});
  if(closed||!same(s,q)||!str(q.cue)||!finite(q.at)||!stamp(q.t))return no('scope');
  const relevant=[...associations.values()].filter(x=>x.cue===q.cue).map(x=>{
   const sources=x.sources.filter(r=>r.t<q.t&&r.at<q.at),mine=own.filter(r=>r.cue===x.cue&&r.motor===x.motor&&r.at<q.at);
   const summary=personal.get(key(x.cue,x.motor));
   const confirmed=summary?.confirmed?.at<q.at?summary.confirmed:null,contradicted=summary?.contradicted?.at<q.at?summary.contradicted:null;
   const personallyConfirmed=!!confirmed||mine.some(r=>r.effect==='custody-acquired'),personallyContradicted=!!contradicted||mine.some(r=>r.effect==='observed-nondetachment');
   const personalHistoryIncomplete=personalOverflow&&!summary;
   return {cue:x.cue,motor:x.motor,sources:structuredClone(sources),distinctSources:sources.length,personallyConfirmed,personallyContradicted,personalHistoryIncomplete,ownEvidence:structuredClone([...new Map([...mine,...[confirmed,contradicted].filter(Boolean)].map(r=>[r.event,r])).values()]),provenance:'tentative-social-consolidation',uncertain:true};
  }).filter(x=>x.sources.length);
  const supported=relevant.filter(x=>x.distinctSources>=R.minimumDistinctSources&&!x.personallyConfirmed&&!x.personallyContradicted&&!x.personalHistoryIncomplete);
  return {reason:supported.length===1?'retained-tentative-association':supported.length>1?'multiple-tentative-motors':relevant.length?'insufficient-or-personal-evidence':'no-association',authority:false,associations:relevant,supported};
 }
 return Object.freeze({observe,receiveOwn,query,inspect:()=>structuredClone({associations:[...associations.values()],own,personal:[...personal.values()],personalOverflow}),close(){closed=true;associations.clear();own=[];personal.clear();personalOverflow=false;seenOwn.clear();}});
}
