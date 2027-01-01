// A generic visible-event source hypothesis. Learn delays from distinct
// actual personal evidence sources, not a supplied peer outcome or action
// recipe. The body host determines which own observed change was attested.
export const OWN_DELAY_RULES=Object.freeze({records:64,witnesses:64,minOwnSources:2,minTolerance:2,relativeTolerance:.10});
const keys=['actor','session','epoch','scene'],same=(s,r)=>r&&keys.every(k=>s[k]===r[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,time=x=>Number.isFinite(x)&&x>=0;
export function createOwnDelaySourceHypothesis(scope,attestOwn,attestWitness){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||typeof attestOwn!=='function'||typeof attestWitness!=='function')throw new TypeError('invalid private source hypothesis scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));let own=[],witnesses=[],lastOwn=-1,lastWitness=-1,closed=false;
 function remember(evidence){
  if(closed)return null;const r=attestOwn(s.actor,evidence);
  if(!same(s,r)||!['category','sourceTarget','identity'].every(k=>str(r[k]))||!time(r.eventAt)||!time(r.observedAt)||r.observedAt<=r.eventAt||r.observedAt<lastOwn||own.some(x=>x.identity===r.identity))return null;
  const z={...s,category:r.category,sourceTarget:r.sourceTarget,identity:r.identity,eventAt:r.eventAt,observedAt:r.observedAt,delay:r.observedAt-r.eventAt};
  own.push(z);lastOwn=r.observedAt;if(own.length>OWN_DELAY_RULES.records)own.shift();return structuredClone(z);
 }
 function observe(evidence){
  if(closed)return null;const r=attestWitness(s.actor,evidence);
  if(!same(s,r)||!['peer','sourceTarget','sourceCue','identity'].every(k=>str(r[k]))||r.peer===s.actor||!time(r.at)||r.at<lastWitness||witnesses.some(x=>x.identity===r.identity))return null;
  const z={...s,peer:r.peer,sourceTarget:r.sourceTarget,sourceCue:r.sourceCue,identity:r.identity,at:r.at};
  witnesses.push(z);lastWitness=r.at;if(witnesses.length>OWN_DELAY_RULES.witnesses)witnesses.shift();return structuredClone(z);
 }
 function infer(q){
  const no=reason=>({reason,guaranteed:false});
  if(closed||!same(s,q)||!['category','peer'].every(k=>str(q[k]))||q.peer===s.actor||!time(q.at)||q.provenance!=='tentative-own-pose-match')return no('scope-or-unrecognized-pose');
  const earlier=own.filter(r=>r.category===q.category&&r.observedAt<q.at),by=new Map();
  for(const r of earlier){if(!by.has(r.sourceTarget))by.set(r.sourceTarget,[]);by.get(r.sourceTarget).push(r.delay);}
  if(by.size<OWN_DELAY_RULES.minOwnSources)return {...no('insufficient-own-delay'),sources:by.size};
  // Equal weight per distinct first-person source. Keep the observed range
  // not a fabricated mean delay; ambiguity is evidence to abstain.
  const per=[...by].map(([source,values])=>({source,low:Math.min(...values),high:Math.max(...values),median:(v=>v.length%2?v[Math.floor(v.length/2)]:(v[v.length/2-1]+v[v.length/2])/2)(values.slice().sort((a,b)=>a-b))}));
  const mid=per.map(x=>x.median).sort((a,b)=>a-b),median=mid.length%2?mid[Math.floor(mid.length/2)]:(mid[mid.length/2-1]+mid[mid.length/2])/2,tolerance=Math.max(OWN_DELAY_RULES.minTolerance,OWN_DELAY_RULES.relativeTolerance*median);
  const low=Math.max(0,Math.min(...per.map(x=>x.low))-tolerance),high=Math.max(...per.map(x=>x.high))+tolerance;
  const candidates=witnesses.filter(w=>w.peer===q.peer&&w.at<q.at&&q.at-w.at>=low&&q.at-w.at<=high);
  return {reason:candidates.length===1?'tentative-visible-source':candidates.length?'ambiguous-visible-sources':'no-visible-source',category:q.category,low,high,sources:per,candidates:structuredClone(candidates),guaranteed:false};
 }
 return Object.freeze({remember,observe,infer,inspect:()=>structuredClone({own,witnesses}),close(){closed=true;own=[];witnesses=[];}});
}
