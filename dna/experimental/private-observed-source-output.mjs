// Tentative observer-local visible source/output association, distinct
// from own paid experience. The host attests a continuous local perceptual
// change; no peer action, outcome reward or private body state enters.
export const OBSERVED_SOURCE_OUTPUT_RULES=Object.freeze({historyLimit:128,maxAgeSeconds:300});
const R=OBSERVED_SOURCE_OUTPUT_RULES,K=['actor','session','epoch','scene'],match=(s,e)=>e&&K.every(k=>s[k]===e[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite;
const valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function createPrivateObservedSourceOutput(scope,attest){
 if(!valid(scope)||typeof attest!=='function')throw TypeError('private observer source-output scope');
 const s=structuredClone(scope),records=[],seen=new Set();let closed=false;
 function receive(evidence){if(closed)return no('closed');let r;try{r=attest(s,evidence);}catch{return no('unattested');}
  if(!match(s,r)||!str(r.event)||!str(r.peer)||r.peer===s.actor||!str(r.source)||!str(r.sourceCue)||!(r.detail===null||str(r.detail))||!str(r.output)||r.output===r.source||!str(r.outputCue)||!finite(r.at)||r.at<0||r.continuous!==true||r.provenance!=='visible-cochange-not-own-experience')return no('unverified-observed-relation');
  if(seen.has(r.event)||records.length&&r.at<records.at(-1).at)return no('duplicate-or-stale-observation');
  records.push(structuredClone(r));seen.add(r.event);if(records.length>R.historyLimit){const x=records.shift();seen.delete(x.event);}return no('retained-tentative-observed-source-output');
 }
 function read(q){
  if(closed||!match(s,q)||!str(q.source)||!str(q.sourceCue)||!(q.detail===null||str(q.detail))||!finite(q.at))return no('invalid-query');
  const earlier=records.filter(x=>x.at<q.at&&q.at-x.at<=R.maxAgeSeconds&&x.sourceCue===q.sourceCue);
  const exact=earlier.filter(x=>x.source===q.source&&x.detail===q.detail),similar=q.detail===null?[]:earlier.filter(x=>x.source!==q.source&&x.detail===q.detail),base=exact.length?exact:similar;
  if(!base.length)return no('no-prior-visible-relation');
  const distinct=new Map();for(const e of base)distinct.set(e.source,e);const counts=new Map();for(const e of distinct.values()){if(!counts.has(e.outputCue))counts.set(e.outputCue,[]);counts.get(e.outputCue).push(e);}
  const options=[...counts.entries()].map(([cue,rs])=>({cue,count:rs.length,events:rs.map(x=>x.event)})).sort((a,b)=>b.count-a.count||a.cue.localeCompare(b.cue));
  return no('tentative-observed-source-output',{level:exact.length?'same-visible-source':'similar-visible-detail',options,top:options.length===1||options[0].count>options[1].count?options[0].cue:null,provenance:'observed-not-experienced'});
 }
 // The recent association and a durable perceptual relation are separate:
 // decaying salience must not erase what the individual observed. This never
 // asserts that an output still exists. Recent conflicting evidence wins;
 // older generalization needs at least two distinct matching sources.
 function readConsolidated(q){
  const current=read(q);if(current.reason!=='no-prior-visible-relation')return current;
  if(q.detail===null)return current;
  const earlier=records.filter(x=>x.at<q.at&&x.sourceCue===q.sourceCue&&x.detail===q.detail);
  const exact=earlier.filter(x=>x.source===q.source),similar=earlier.filter(x=>x.source!==q.source);
  const base=exact.length?exact:similar;
  const sources=new Set(base.map(x=>x.source)),cues=new Set(base.map(x=>x.outputCue));
  if(!base.length||!exact.length&&sources.size<2||cues.size!==1)return current;
  const top=base[0].outputCue;
  return no('consolidated-observed-source-output',{level:exact.length?'remembered-source':'repeated-visible-detail',top,options:[{cue:top,count:sources.size,events:base.map(x=>x.event)}],oldestSeconds:q.at-base[0].at,newestSeconds:q.at-base.at(-1).at,provenance:'observed-not-experienced',availability:'unknown'});
 }
 return Object.freeze({receive,read,readConsolidated,inspect:()=>records.map(r=>structuredClone(r)),close(){closed=true;records.length=0;seen.clear();}});
}
