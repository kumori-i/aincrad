// Bounded reach between actual sensed relative positions. The host supplies
// conservative physical speed and sampling limits; no target semantics.
const finite=Number.isFinite,point=x=>x&&finite(x.x)&&finite(x.y),norm=p=>Math.hypot(p.x,p.y);
const invalid=reason=>({ok:false,reason});
export function attestReachEnvelope(samples,{reach,maxRelativeSpeed,maxGapSeconds}={}){
 if(!Array.isArray(samples)||samples.length<3||![reach,maxRelativeSpeed,maxGapSeconds].every(x=>finite(x)&&x>0))return invalid('bad-envelope-contract');
 let maxObserved=0,upper=0;
 for(let i=0;i<samples.length;i++){
  const s=samples[i];if(!finite(s?.at)||!point(s.relative))return invalid('bad-relative-observation');
  const d=norm(s.relative);maxObserved=Math.max(maxObserved,d);if(d>reach)return invalid('observed-outside-reach');
  if(i===0)continue;
  const p=samples[i-1],dt=s.at-p.at;
  if(!(dt>0&&dt<=maxGapSeconds+1e-8))return invalid('missing-or-stale-observation');
  if(norm({x:s.relative.x-p.relative.x,y:s.relative.y-p.relative.y})>maxRelativeSpeed*dt+1e-8)return invalid('unbounded-relative-motion');
  // Every instant is within half an interval of one observed endpoint.
  // Triangle inequality gives a conservative upper envelope for relative range.
  const bound=Math.max(d,norm(p.relative))+maxRelativeSpeed*dt/2;
  if(bound>reach+1e-8)return invalid('uncertain-between-samples');
  upper=Math.max(upper,bound);
 }
 return {ok:true,observations:samples.length,maxObserved,reachUpperBound:upper,reach,maxRelativeSpeed};
}
