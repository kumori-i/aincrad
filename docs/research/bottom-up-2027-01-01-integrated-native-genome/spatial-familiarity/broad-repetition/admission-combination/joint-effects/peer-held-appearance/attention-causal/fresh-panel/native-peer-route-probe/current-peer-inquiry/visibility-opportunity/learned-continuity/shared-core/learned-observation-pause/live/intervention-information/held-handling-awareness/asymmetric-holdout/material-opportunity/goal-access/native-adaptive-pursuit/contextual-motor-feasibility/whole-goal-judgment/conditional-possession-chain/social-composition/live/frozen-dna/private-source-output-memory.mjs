// Learn what material appearance follows a personally experienced
// physical source action. Both source and output cues are opaque observed
// appearances, and optional visible detail is an independently tested
// feature; no plant, food, object-use or material value labels.
export const SOURCE_OUTPUT_RULES=Object.freeze({historyLimit:128,minDistinct:1});
const R=SOURCE_OUTPUT_RULES,K=['actor','session','epoch','scene'],match=(s,e)=>e&&K.every(k=>s[k]===e[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite;
const valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function createPrivateSourceOutputMemory(scope,attest){
 if(!valid(scope)||typeof attest!=='function')throw TypeError('private source-output scope');
 const s=structuredClone(scope),records=[],seen=new Set();let closed=false;
 function receive(raw){if(closed)return no('closed');let e;try{e=attest(s,raw);}catch{return no('unattested');}
  if(!match(s,e)||!str(e.event)||!str(e.source)||!str(e.sourceCue)||!(e.detail===null||str(e.detail))||!str(e.motor)||!str(e.output)||e.output===e.source||!str(e.outputCue)||!finite(e.startedAt)||!finite(e.completedAt)||e.completedAt<=e.startedAt||!finite(e.paid)||e.paid<=0||e.paid>e.completedAt-e.startedAt+1e-6)return no('unverified-paid-source-output');
  if(seen.has(e.event)||records.length&&e.completedAt<records.at(-1).completedAt)return no('duplicate-or-stale');
  records.push(structuredClone(e));seen.add(e.event);if(records.length>R.historyLimit){const z=records.shift();seen.delete(z.event);}return no('retained-own-source-output');
 }
 function read(q){
  if(closed||!match(s,q)||!str(q.source)||!str(q.sourceCue)||!(q.detail===null||str(q.detail))||!str(q.motor)||!finite(q.at))return no('invalid-query');
  const earlier=records.filter(e=>e.completedAt<q.at&&e.source!==q.source&&e.motor===q.motor&&e.sourceCue===q.sourceCue);
  const estimate=xs=>{const distinct=new Map();for(const e of xs)distinct.set(e.source,e);if(distinct.size<R.minDistinct)return null;const counts=new Map();for(const e of distinct.values()){if(!counts.has(e.outputCue))counts.set(e.outputCue,[]);counts.get(e.outputCue).push(e);}const options=[...counts.entries()].map(([cue,v])=>({cue,count:v.length,probability:v.length/distinct.size,events:v.map(e=>e.event)})).sort((a,b)=>b.count-a.count||a.cue.localeCompare(b.cue));return {options,count:distinct.size,top:options.length===1||options[0].count>options[1].count?options[0].cue:null};};
  const basic=estimate(earlier),detail=q.detail===null?null:estimate(earlier.filter(x=>x.detail===q.detail));
  if(!basic)return no('insufficient-prior-source-experience',{basic:null,detail:null});
  const unseenVisibleDetail=q.detail!==null&&!detail&&earlier.some(e=>e.detail!==null&&e.detail!==q.detail);
  return no('tentative-own-source-output-expectation',{basic,detail,unseenVisibleDetail,detailStatus:unseenVisibleDetail?'visible-detail-differs-from-prior':detail?'prior-matching-visible-detail':'no-detail-evidence'});
 }
 // Keep exact firsthand episodic recall separate from the distinct-source
 // abstraction test. An earlier paid experience is not current availability.
 function readEpisodic(q){
  const abstract=read(q);if(abstract.reason==='invalid-query')return abstract;
  if(q.detail===null)return no('no-exact-visible-detail');
  const xs=records.filter(e=>e.completedAt<q.at&&e.source===q.source&&e.sourceCue===q.sourceCue&&e.detail===q.detail&&e.motor===q.motor);
  if(!xs.length)return no('no-prior-own-source-episode');
  const cues=new Set(xs.map(x=>x.outputCue));
  if(cues.size!==1)return no('conflicting-own-source-episodes',{events:xs.map(x=>x.event)});
  return no('own-source-episodic-expectation',{top:xs[0].outputCue,events:xs.map(x=>x.event),count:xs.length,latestAt:xs.at(-1).completedAt,availability:'unknown',provenance:'own-paid-experience'});
 }
 // A personally observed source's material appearance is a relation
 // separate from which motor produced it. Do not claim that another
 // motor can produce it, or that a particular output is still available.
 function readAppearance(q){
  if(closed||!match(s,q)||!str(q.source)||!str(q.sourceCue)||!(q.detail===null||str(q.detail))||!finite(q.at))return no('invalid-query');
  if(q.detail===null)return no('no-exact-visible-detail');
  const earlier=records.filter(e=>e.completedAt<q.at&&e.sourceCue===q.sourceCue&&e.detail===q.detail),exact=earlier.filter(e=>e.source===q.source),similar=earlier.filter(e=>e.source!==q.source),xs=exact.length?exact:similar;
  if(!xs.length||!exact.length&&new Set(xs.map(e=>e.source)).size<2)return no('insufficient-own-appearance-relation');
  const cues=new Set(xs.map(e=>e.outputCue));
  if(cues.size!==1)return no('conflicting-own-appearance-relation',{events:xs.map(e=>e.event)});
  return no('own-source-appearance-association',{level:exact.length?'same-visible-source':'matching-detail-distinct-sources',top:xs[0].outputCue,events:xs.map(e=>e.event),motors:[...new Set(xs.map(e=>e.motor))],distinct:new Set(xs.map(e=>e.source)).size,availability:'unknown',actionEffect:'conditional-on-actually-produced',provenance:'own-paid-experience'});
 }
 return Object.freeze({receive,read,readEpisodic,readAppearance,inspect:()=>records.map(e=>structuredClone(e)),close(){closed=true;records.length=0;seen.clear();}});
}
