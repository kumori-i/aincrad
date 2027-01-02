// A private developmental memory of personally paid segment outcomes.
// The host supplies context from local sensation & prior perception, never
// a terrain legality oracle. No action authority, task outcome, or reward.
export const REGIONAL_MOTOR_RULES=Object.freeze({records:256,localOriginRatio:.20,localMaxAge:180,localMinEvents:2,contextMinEvents:4,contextMinTargets:2,conditionThreshold:.80,maxSegments:128,directionalCosine:.90,lengthRatio:2,directionalMinEvents:2,regionalMinEvents:3,regionalDiversityCosine:.5});
const R=REGIONAL_MOTOR_RULES,keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=160,finite=Number.isFinite,point=p=>p&&finite(p.x)&&finite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),scopeOk=s=>s&&str(s.actor)&&str(s.session)&&str(s.scene)&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,r)=>r&&keys.every(k=>s[k]===r[k]),result=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
const bodyKeys=['stamina','fatigue','energy','wetness','sleepiness'];
const validContext=c=>c&&str(c.motor)&&str(c.ground)&&(c.terrain===null||str(c.terrain))&&point(c.start)&&point(c.target)&&dist(c.start,c.target)>0&&finite(c.at)&&c.body&&bodyKeys.every(k=>str(c.body[k]));
const bodyCore=c=>bodyKeys.map(k=>c.body[k]),contextKey=c=>[c.motor,c.ground,c.terrain,...bodyCore(c)],perceptKey=c=>[c.motor,c.ground,c.terrain];
const originMatch=(a,b)=>same(perceptKey(a),perceptKey(b))&&dist(a.start,b.start)<=Math.max(1e-6,R.localOriginRatio*Math.min(dist(a.start,a.target),dist(b.start,b.target)));
const localMatch=(a,b)=>originMatch(a,b)&&same(a.target,b.target);
const cosine=(a,b)=>((a.target.x-a.start.x)*(b.target.x-b.start.x)+(a.target.y-a.start.y)*(b.target.y-b.start.y))/(dist(a.start,a.target)*dist(b.start,b.target));
const lengthComparable=(a,b)=>Math.max(dist(a.start,a.target),dist(b.start,b.target))/Math.min(dist(a.start,a.target),dist(b.start,b.target))<=R.lengthRatio;

const scopedSegment=(c,s)=>s&&Number.isSafeInteger(s.index)&&s.index>=0&&s.index<R.maxSegments&&validContext(s.context)&&s.context.at>=c.startedAt&&s.context.at<=c.endedAt&&s.context.motor===c.motor&&point(s.start)&&same(s.start,s.context.start)&&finite(s.paid)&&s.paid>0&&finite(s.propulsion)&&s.propulsion>=0&&finite(s.signed)&&Math.abs(s.signed)<=s.propulsion+1e-6&&point(s.end)&&['reached','blocked','unresolved'].includes(s.outcome)&&s.paid<=c.endedAt-c.startedAt+1e-6;
function label(r,s){
 const length=dist(s.start,s.context.target),closure=length-dist(s.end,s.context.target);
 // Passive current can reach a point without the motor providing a
 // useful means. Require attributable propulsion and observed closure.
 if(s.outcome==='reached'&&length>=3&&s.propulsion>=length*.5&&s.signed>=length*.5&&closure>=length*.5)return 1;
 // A physically funded blocked segment is not a blanket failure of the
 // motor, source or goal; terminal blocked index must be attestable.
 if(s.outcome==='blocked'&&r.terminal==='blocked'&&s.index===r.terminalIndex&&s.paid>=.99)return 0;
 return null;
}
function prediction(xs){const events=new Set(xs.map(r=>r.event)).size,targets=new Set(xs.map(r=>JSON.stringify(r.context.target))).size;const n=xs.length,success=xs.reduce((s,r)=>s+r.label,0);return {events,targets,n,success,probability:(success+1)/(n+2),observations:xs.map(r=>({event:r.event,index:r.index,label:r.label}))};}
export function createOwnRegionalMotorFeasibility(scope,attestAttempt,attestContext){
 if(!scopeOk(scope)||typeof attestAttempt!=='function'||typeof attestContext!=='function')throw TypeError('private motor scope and receipt/context ports required');
 const s=structuredClone(scope),records=[];let lastEvent=0,lastEnd=-Infinity,evicted=0,closed=false;
 function receive(e){
  if(closed)return result('closed');let r;try{r=attestAttempt(s,e);}catch{return result('unattested');}
  if(!match(s,r)||!Number.isSafeInteger(r.event)||r.event<=lastEvent||!str(r.motor)||!finite(r.startedAt)||!finite(r.endedAt)||r.startedAt<lastEnd-1e-7||!(r.endedAt>r.startedAt)||!['blocked','arrived','other'].includes(r.terminal)||!Number.isSafeInteger(r.terminalIndex)||r.terminalIndex<0||r.terminalIndex>R.maxSegments||!Array.isArray(r.segments)||!r.segments.length||r.segments.length>R.maxSegments||r.segments.some(x=>!scopedSegment(r,x))||new Set(r.segments.map(x=>x.index)).size!==r.segments.length||r.segments.reduce((v,x)=>v+x.paid,0)>r.endedAt-r.startedAt+1e-6||r.segments.some(x=>x.outcome==='reached'&&x.index>=r.terminalIndex||x.outcome==='blocked'&&(r.terminal!=='blocked'||x.index!==r.terminalIndex)))return result('invalid-attempt');
  lastEvent=r.event;lastEnd=r.endedAt;let retained=0;
  for(const x of r.segments){const y=label(r,x);if(y===null)continue;records.push({...structuredClone(x),label:y,event:r.event,endedAt:r.endedAt});retained++;if(records.length>R.records){records.shift();evicted++;}}
  return result('received',{retained,unresolved:r.segments.length-retained});
 }
 function query(e){
  if(closed)return result('closed');let q;try{q=attestContext(s,e);}catch{return result('unattested');}
  if(!match(s,q)||q.authority!==false||!validContext(q.context)||q.context.at<lastEnd-1e-7)return result('invalid-context');
  const c=q.context,prior=records.filter(r=>r.endedAt<c.at),motor=prediction(prior.filter(r=>r.context.motor===c.motor)),local=prediction(prior.filter(r=>localMatch(r.context,c)&&same(bodyCore(r.context),bodyCore(c))&&c.at-r.endedAt<=R.localMaxAge)),exact=prediction(prior.filter(r=>c.terrain!==null&&same(contextKey(r.context),contextKey(c)))),percept=prediction(prior.filter(r=>c.terrain!==null&&same(perceptKey(r.context),perceptKey(c))));
  const regionRows=prior.filter(r=>originMatch(r.context,c)&&same(bodyCore(r.context),bodyCore(c))&&c.at-r.endedAt<=R.localMaxAge&&lengthComparable(r.context,c)),region=prediction(regionRows),directional=prediction(regionRows.filter(r=>cosine(r.context,c)>=R.directionalCosine));
  const diverse=regionRows.some((r,i)=>regionRows.slice(i+1).some(v=>cosine(r.context,v.context)<R.regionalDiversityCosine));
  const common={local,directional,region,diverse,exact,percept,motor,historyIncomplete:evicted>0};
  // Incompatible nearby evidence is uncertainty, not permission for a
  // broad prior to erase the local contradiction. Recurrence may change.
  const decide=(e,kind)=>{const p=e.success/e.n;return p>=R.conditionThreshold?result(kind+'-reached', {...common,estimate:e.probability}):p<=1-R.conditionThreshold+1e-9?result(kind+'-blocked',{...common,estimate:e.probability}):result(kind+'-conflicting',{...common,estimate:null});};
  if(local.events>=R.localMinEvents)return decide(local,'local');
  if(local.n>0&&local.success!==local.n)return result('local-warning',{...common,estimate:null});
  // Geometry can share a local motor condition across nearby destinations.
  // Similar heading is a narrower transfer than absolute world location.
  // Require two distinct endpoints and movement events; don't generalize a
  // failed single heading into a region-wide ban.
  if(directional.events>=R.directionalMinEvents&&directional.targets>=2)return decide(directional,'directional');
  if(directional.n&&directional.success!==directional.n)return result('directional-warning',{...common,estimate:null});
  if(region.events>=R.regionalMinEvents&&region.targets>=2&&diverse&&region.success===0)return decide(region,'regional');
  if(region.n&&region.success!==region.n)return result('regional-warning',{...common,estimate:null});
  if(exact.events>=R.contextMinEvents&&exact.targets>=R.contextMinTargets)return decide(exact,'context');
  return result('insufficient-matching-context',{...common,estimate:null});
 }
 return Object.freeze({receive,query,inspect:()=>structuredClone(records),stats:()=>({retained:records.length,evicted,lastEvent}),close(){closed=true;records.length=0;}});
}
