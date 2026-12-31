// Tentative social source hypothesis from own learned delay and visible
// actions. Never accepts the peer's ingestion id or private outcome.
const str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite;
const own=(s,r)=>r&&['actor','session','epoch','scene'].every(k=>s[k]===r[k]);
export const TEMPORAL_RULES=Object.freeze({ownLimit:32,witnessLimit:64,minOwnSources:2,minTolerance:2,relativeTolerance:.10});
export function createExpressionTemporal(scope,attestOwn){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||typeof attestOwn!=='function')throw TypeError('Invalid private temporal scope');
 let records=[],witnesses=[],lastOwn=-Infinity,lastWitness=-Infinity,closed=false,sequence=0;
 function rememberOwn(evidence){
  if(closed)return null;
  const r=attestOwn(scope.actor,evidence);if(!own(scope,r)||!finite(r.recognizedAt)||!finite(r.sampledAt)||r.recognizedAt<=r.sampledAt||r.recognizedAt<lastOwn||!str(r.sourceTarget)||!str(r.ingestionId)||!(r.effect==='discomfort'||['aching','hurting'].includes(r.pain))||records.some(x=>x.ingestionId===r.ingestionId))return null;
  const q={sourceTarget:r.sourceTarget,ingestionId:r.ingestionId,recognizedAt:r.recognizedAt,delay:r.recognizedAt-r.sampledAt};lastOwn=r.recognizedAt;records.push(q);if(records.length>TEMPORAL_RULES.ownLimit)records.shift();return structuredClone(q);
 }
 function witness(r){
  if(closed||!own(scope,r)||!str(r.peer)||r.peer===scope.actor||!str(r.sourceTarget)||!str(r.sourceCue)||!finite(r.at)||r.at<lastWitness)return null;
  const q={id:++sequence,peer:r.peer,sourceTarget:r.sourceTarget,sourceCue:r.sourceCue,at:r.at};lastWitness=r.at;witnesses.push(q);if(witnesses.length>TEMPORAL_RULES.witnessLimit)witnesses.shift();return structuredClone(q);
 }
 function infer(q){
  if(closed||!own(scope,q)||!str(q.peer)||q.peer===scope.actor||!finite(q.at)||q.category!=='bodilyConcern'||q.provenance!=='tentative-own-pose-match')return {reason:'scope-or-not-concern'};
  const earlier=records.filter(r=>r.recognizedAt<q.at),bySource=new Map(earlier.map(r=>[r.sourceTarget,r])),sources=[...bySource.values()];
  if(sources.length<TEMPORAL_RULES.minOwnSources)return {reason:'insufficient-own-delay',sources:sources.length};
  const ds=sources.map(x=>x.delay).sort((a,b)=>a-b),n=ds.length,median=n%2?ds[(n-1)/2]:(ds[n/2-1]+ds[n/2])/2,tolerance=Math.max(TEMPORAL_RULES.minTolerance,TEMPORAL_RULES.relativeTolerance*median),low=Math.max(0,ds[0]-tolerance),high=ds.at(-1)+tolerance;
  const candidates=witnesses.filter(w=>w.peer===q.peer&&w.at<q.at&&q.at-w.at>=low&&q.at-w.at<=high);
  if(candidates.length!==1)return {reason:candidates.length?'ambiguous-visible-source':'no-matching-visible-source',low,high,ownSources:structuredClone(sources),candidates:structuredClone(candidates)};
  return {reason:'tentative-temporal-source',low,high,ownSources:structuredClone(sources),candidate:structuredClone(candidates[0]),guaranteed:false};
 }
 return Object.freeze({rememberOwn,witness,infer,inspect:()=>structuredClone({records,witnesses}),close(){closed=true;records=[];witnesses=[];}});
}
