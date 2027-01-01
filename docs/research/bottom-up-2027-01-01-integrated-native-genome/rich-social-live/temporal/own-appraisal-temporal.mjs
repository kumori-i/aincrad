// Optional private learning module: the same temporal attribution mechanism
// covers different own bodily consequences without associating a peer's
// private body or a named food with a visible source. Shadow only.
const str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite;
const keys=['actor','session','epoch','scene'];
const categories=['bodilyRelief','bodilyConcern'];
const own=(s,r)=>r&&keys.every(k=>s[k]===r[k]);
const rules=Object.freeze({ownLimit:32,witnessLimit:64,minOwnSources:2,minTolerance:2,relativeTolerance:.10});
export function createOwnAppraisalTemporalMemory(scope,attestOwn){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||typeof attestOwn!=='function')throw new TypeError('Invalid private temporal scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));
 let records=[],witnesses=[],lastOwn=-Infinity,lastWitness=-Infinity,closed=false,sequence=0;
 function rememberOwn(evidence){
  if(closed)return [];
  const r=attestOwn(s.actor,evidence);
  if(!own(s,r)||!finite(r.recognizedAt)||!finite(r.sampledAt)||r.sampledAt<0||r.recognizedAt<=r.sampledAt||r.recognizedAt<lastOwn||!str(r.sourceTarget)||!str(r.ingestionId))return [];
  const cs=[];
  if(['hunger','thirst','energy'].some(k=>r[k]==='easing'))cs.push('bodilyRelief');
  if(r.effect==='discomfort'||['aching','hurting'].includes(r.pain))cs.push('bodilyConcern');
  const out=[];
  for(const category of cs){
   if(records.some(x=>x.ingestionId===r.ingestionId&&x.category===category))continue;
   const row={category,sourceTarget:r.sourceTarget,ingestionId:r.ingestionId,recognizedAt:r.recognizedAt,delay:r.recognizedAt-r.sampledAt};
   records.push(row);out.push(row);
   const within=records.filter(x=>x.category===category);
   if(within.length>rules.ownLimit)records.splice(records.indexOf(within[0]),1);
  }
  if(out.length)lastOwn=r.recognizedAt;
  return structuredClone(out);
 }
 function witness(r){
  if(closed||!own(s,r)||!str(r.peer)||r.peer===s.actor||!str(r.sourceTarget)||!str(r.sourceCue)||!finite(r.at)||r.at<0||r.at<lastWitness)return null;
  // Admit only visible fields. Refuse a duplicated exact witness rather than
  // creating artificial ambiguity or amplifying confidence.
  if(witnesses.some(w=>w.peer===r.peer&&w.at===r.at&&w.sourceTarget===r.sourceTarget&&w.sourceCue===r.sourceCue))return null;
  const row={id:++sequence,peer:r.peer,sourceTarget:r.sourceTarget,sourceCue:r.sourceCue,at:r.at};
  witnesses.push(row);lastWitness=r.at;if(witnesses.length>rules.witnessLimit)witnesses.shift();
  return structuredClone(row);
 }
 function infer(q){
  if(closed||!own(s,q)||!str(q.peer)||q.peer===s.actor||!finite(q.at)||!categories.includes(q.category)||q.provenance!=='tentative-own-pose-match')return {reason:'scope-or-unqualified-appraisal',authority:false};
  const earlier=records.filter(r=>r.category===q.category&&r.recognizedAt<q.at);
  const sources=[...new Map(earlier.map(r=>[r.sourceTarget,r])).values()];
  if(sources.length<rules.minOwnSources)return {reason:'insufficient-own-delay',category:q.category,sources:sources.length,authority:false};
  const ds=sources.map(x=>x.delay).sort((a,b)=>a-b),n=ds.length,median=n%2?ds[(n-1)/2]:(ds[n/2-1]+ds[n/2])/2;
  const tol=Math.max(rules.minTolerance,rules.relativeTolerance*median),low=Math.max(0,ds[0]-tol),high=ds.at(-1)+tol;
  const candidates=witnesses.filter(w=>w.peer===q.peer&&w.at<q.at&&q.at-w.at>=low&&q.at-w.at<=high);
  const common={category:q.category,low,high,ownSources:structuredClone(sources),authority:false};
  if(candidates.length!==1)return {...common,reason:candidates.length?'ambiguous-visible-source':'no-matching-visible-source',candidates:structuredClone(candidates)};
  return {...common,reason:'tentative-temporal-source',candidate:structuredClone(candidates[0]),guaranteed:false};
 }
 return Object.freeze({rememberOwn,witness,infer,inspect:()=>structuredClone({records,witnesses}),close(){closed=true;records=[];witnesses=[];}});
}
