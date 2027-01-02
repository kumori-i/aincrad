// Continuous firsthand physical-effect memory, independent of whether a
// goal finished. A paid motor action may produce propulsion yet little net
// change. Preserve both observed effects; do not label a timeout a failed
// skill, credit drift as intentional work, or learn from nonpayment.
export const EFFORT_YIELD_RULES=Object.freeze({records:256,minPaid:.25,minEvents:4,minTargets:2,localOriginRatio:.20,headingCosine:.9,localMaxAge:180,maxSegments:128});
const R=EFFORT_YIELD_RULES,K=['actor','session','epoch','scene'],finite=Number.isFinite,str=x=>typeof x==='string'&&x.length>0&&x.length<=160,point=x=>x&&finite(x.x)&&finite(x.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),scopeOk=s=>s&&str(s.actor)&&str(s.session)&&str(s.scene)&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,r)=>r&&K.every(k=>s[k]===r[k]),res=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra}),clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const bodyKeys=['stamina','fatigue','energy','wetness','sleepiness'],body=c=>bodyKeys.map(k=>c.body[k]),percept=c=>[c.motor,c.ground,c.terrain],valid=c=>c&&str(c.motor)&&str(c.ground)&&(c.terrain===null||str(c.terrain))&&c.body&&bodyKeys.every(k=>str(c.body[k]))&&point(c.start)&&point(c.target)&&dist(c.start,c.target)>0&&finite(c.at);
const cosine=(a,b)=>((a.target.x-a.start.x)*(b.target.x-b.start.x)+(a.target.y-a.start.y)*(b.target.y-b.start.y))/(dist(a.start,a.target)*dist(b.start,b.target));
function measures(x){const len=dist(x.start,x.context.target),closure=len-dist(x.end,x.context.target),rate=closure/x.paid,propulsionRate=x.propulsion/x.paid;
 // Closure and propulsion are distinct. An agent carried passively toward
 // a target still has no demonstrated intentional propulsion.
 const usefulYield=x.propulsion>1e-8?clamp(closure/x.propulsion,-1,1):0;
 return {closure,rate,propulsionRate,usefulYield,completionFraction:clamp(closure/len,-1,1),propelled:x.propulsion>1e-8};}
const fields=['rate','propulsionRate','usefulYield','completionFraction'];
function summary(xs){const n=xs.length,events=new Set(xs.map(r=>r.event)).size,targets=new Set(xs.map(r=>JSON.stringify(r.context.target))).size;const supported=events>=R.minEvents&&targets>=R.minTargets;return {n,events,targets,supported,means:n?Object.fromEntries(fields.map(k=>[k,xs.reduce((z,r)=>z+r.measure[k],0)/n])):null,observations:xs.map(x=>({event:x.event,index:x.index})),negativeNet:xs.filter(x=>x.measure.rate<=0).length,paid:xs.reduce((z,x)=>z+x.paid,0)};}
export function createOwnPaidEffortYield(scope,attest,attestContext){
 if(!scopeOk(scope)||typeof attest!=='function'||typeof attestContext!=='function')throw TypeError('private paid effort evidence/context ports required');const s=structuredClone(scope),records=[];let last=0,end=-Infinity,closed=false;
 function receive(e){if(closed)return res('closed');let r;try{r=attest(s,e);}catch{return res('unattested');}
  if(!match(s,r)||!Number.isSafeInteger(r.event)||r.event<=last||!str(r.motor)||!finite(r.startedAt)||!finite(r.endedAt)||r.startedAt<end-1e-7||r.endedAt<=r.startedAt||!Array.isArray(r.segments)||!r.segments.length||r.segments.length>R.maxSegments||new Set(r.segments.map(x=>x.index)).size!==r.segments.length||r.segments.some(x=>!Number.isSafeInteger(x.index)||x.index<0||x.index>=R.maxSegments||!valid(x.context)||x.context.motor!==r.motor||x.context.at<r.startedAt||x.context.at>r.endedAt||!same(x.start,x.context.start)||!point(x.end)||!finite(x.paid)||x.paid<=0||!finite(x.propulsion)||x.propulsion<0||!finite(x.signed)||Math.abs(x.signed)>x.propulsion+1e-6)||r.segments.reduce((z,x)=>z+x.paid,0)>r.endedAt-r.startedAt+1e-6)return res('invalid-attempt');
  const added=[];for(const x of r.segments){if(x.paid<R.minPaid)continue;const measure=measures(x);if(fields.some(k=>!finite(measure[k])))continue;const row={...structuredClone(x),event:r.event,endedAt:r.endedAt,measure};records.push(row);added.push(structuredClone(row));if(records.length>R.records)records.shift();}last=r.event;end=r.endedAt;return res('retained-paid-effects',{added});
 }
 function query(e){if(closed)return res('closed');let q;try{q=attestContext(s,e);}catch{return res('unattested');}if(!match(s,q)||q.authority!==false||!valid(q.context)||q.context.at<end-1e-7)return res('invalid-query');
  const c=q.context,prior=records.filter(x=>x.endedAt<c.at),pm=prior.filter(x=>x.context.motor===c.motor),pc=pm.filter(x=>c.terrain!==null&&same(percept(x.context),percept(c))),bc=pc.filter(x=>same(body(x.context),body(c))),local=pc.filter(x=>c.at-x.endedAt<=R.localMaxAge&&dist(x.context.start,c.start)<=R.localOriginRatio*Math.min(dist(x.context.start,x.context.target),dist(c.start,c.target))&&cosine(x.context,c)>=R.headingCosine);
  return res('prior-paid-effect-estimates',{motor:summary(pm),percept:summary(pc),body:summary(bc),local:summary(local)});
 }
 return Object.freeze({receive,query,inspect:()=>structuredClone(records),close(){closed=true;records.length=0;}});
}
