// Experimental private predictive memory. The port receives only attested
// own qualitative sensation, never physiology stocks, peer states or rewards.
export const OWN_BODY_FORECAST_RULES=Object.freeze({cadence:10,horizon:30,limit:256,priorChange:.1,priorMass:4,maxDimensions:32,maxLabelLength:128});
const R=OWN_BODY_FORECAST_RULES;
const str=x=>typeof x==='string'&&x.length>0&&x.length<R.maxLabelLength;
const clone=structuredClone;
function distribution(from,past){
 const state=past.filter(r=>r.from===from),changed=rs=>rs.filter(r=>r.from!==r.after),g=changed(past),s=changed(state),mass=R.priorMass;
 const pg=(g.length+mass*R.priorChange)/(past.length+mass),ps=(s.length+mass*pg)/(state.length+mass);
 const labels=[...new Set([from,...past.flatMap(r=>[r.from,r.after])])].sort(),alts=[...labels.filter(x=>x!==from),null];
 const destinations=g.filter(r=>r.after!==from),counts=xs=>new Map(alts.map(x=>[x,xs.filter(r=>r.after===x).length]));
 const gc=counts(destinations),sc=counts(s),general=alts.map(x=>(gc.get(x)+mass/alts.length)/(destinations.length+mass)),specific=alts.map((x,i)=>(sc.get(x)+mass*general[i])/(s.length+mass));
 return {states:[from,...alts],persistence:[1,...alts.map(()=>0)],base:[1-pg,...general.map(x=>pg*x)],learned:[1-ps,...specific.map(x=>ps*x)],priorCount:past.length,matchedCount:state.length,matchedChanges:s.length};
}
export function createOwnBodyForecast(actor,session,epoch,dimensions,attest){
 if(!str(actor)||!str(session)||!Number.isSafeInteger(epoch)||epoch<0||!Array.isArray(dimensions)||new Set(dimensions).size!==dimensions.length||!dimensions.length||dimensions.length>R.maxDimensions||dimensions.some(d=>!str(d)||d==='activity')||typeof attest!=='function')throw Error('invalid body forecast scope');
 const keys=[...dimensions];let last=null,lastSeenAt=-Infinity,sequence=-1,pending=[],records=[],closed=false;
 function reset(){last=null;pending=[];records=[];}
 function observe(evidence){
  if(closed)return null;const q=attest(actor,evidence);
  if(!q||q.actor!==actor||q.session!==session||q.epoch!==epoch||!Number.isSafeInteger(q.sequence)||q.sequence<=sequence||!Number.isFinite(q.at)||q.at<0||q.at<=lastSeenAt||!['AWAKE','COLLAPSED','RECOVERING'].includes(q.lifecycle)||!q.body||keys.some(d=>!Object.hasOwn(q.body,d)||!str(q.body[d]))||last!==null&&q.at<=last)return null;
  sequence=q.sequence;lastSeenAt=q.at;
  if(q.lifecycle!=='AWAKE'){reset();return {reason:'inactive-reset',forecast:null,resolved:[]};}
  if(last!==null&&Math.abs(q.at-last-R.cadence)>1e-8)reset();
  const body=Object.fromEntries(keys.map(d=>[d,q.body[d]]));
  const estimates=Object.fromEntries(keys.map(d=>[d,distribution(body[d],records.filter(r=>r.ended<q.at).map(r=>({from:r.before[d],after:r.after[d]})))]));
  const due=pending.filter(p=>Math.abs(q.at-p.at-R.horizon)<1e-8);
  if(due.length>1)throw Error('duplicate forecast');
  const resolved=due.map(p=>({at:p.at,ended:q.at,before:p.body,after:body,estimates:p.estimates}));
  for(const r of resolved){records.push({at:r.at,ended:r.ended,before:clone(r.before),after:clone(r.after)});if(records.length>R.limit)records.shift();}
  pending=pending.filter(p=>q.at-p.at<R.horizon-1e-8);
  pending.push({at:q.at,body:clone(body),estimates:clone(estimates)});last=q.at;
  return {reason:'observed',forecast:{at:q.at,estimates:clone(estimates)},resolved:clone(resolved)};
 }
 return Object.freeze({observe,inspect:()=>clone(records),stats:()=>({retained:records.length,pending:pending.length,scope:{actor,session,epoch}}),close(){reset();closed=true;}});
}
