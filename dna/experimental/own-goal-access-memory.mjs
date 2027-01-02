// Private, environment-agnostic access evidence; separate from learned method
// competence or need value. The host attests paid traversals. A signal has
// no authority until the current host offers an existing same-goal action.
export const GOAL_ACCESS_RULES=Object.freeze({window:3,maxGapSeconds:60,priorBaseFailures:2,originRelative:.05,maximumPathCostRatio:1.5,historyLimit:128,maximumOptions:25});
const R=GOAL_ACCESS_RULES,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),str=x=>typeof x==='string'&&x.length>0&&x.length<=160,finite=x=>Number.isFinite(x),keys=['actor','session','epoch','scene'],match=(a,b)=>a&&b&&keys.every(k=>a[k]===b[k]),scopeOk=s=>s&&str(s.actor)&&str(s.session)&&Number.isSafeInteger(s.epoch)&&s.epoch>=0&&str(s.scene),actionOk=x=>x&&str(x.type)&&point(x.target),anchorOk=x=>x&&str(x.source)&&finite(x.seenAt)&&point(x.position),sameAnchor=(a,b)=>a.source===b.source&&a.seenAt===b.seenAt&&same(a.position,b.position),relative=(a,b,target)=>dist(a,b)<=Math.max(1e-6,dist(a,target)*R.originRelative),positive=x=>finite(x)&&x>0;
const optionOk=x=>x&&actionOk(x.action)&&positive(x.cost)&&Array.isArray(x.prefix)&&x.prefix.length<=2&&x.prefix.every(point)&&['route','alternate-motor'].includes(x.origin);
const result=(reason,extra={})=>({reason,authority:false,...extra});
function newRecord(scope,r){if(!match(scope,r)||!anchorOk(r.anchor)||!str(r.goal)||!actionOk(r.action)||!Array.isArray(r.prefix)||r.prefix.length>2||!r.prefix.every(point)||!point(r.start)||!point(r.end)||!finite(r.startAt)||!finite(r.endAt)||!(r.startAt<r.endAt&&r.anchor.seenAt<=r.startAt)||!positive(r.paid)||r.paid>r.endAt-r.startAt+1e-7||typeof r.ok!=='boolean'||!Number.isSafeInteger(r.event)||r.event<=0||!str(r.receipt)||!['effective-completion','paid-uncompleted'].includes(r.outcome)||r.ok!==(r.outcome==='effective-completion'))return null;return structuredClone(r);}
// A precise query may indicate uncertainty despite successful earlier skill.
// No global map, food label, or external objective/reward enters here.
export function createGoalAccessMemory(scope,attest){if(!scopeOk(scope)||typeof attest!=='function')throw TypeError('goal-access scope/receipt port');const s=structuredClone(scope),records=[],seen=new Set();let lastEvent=0,lastAt=-Infinity,closed=false;
function receive(evidence){if(closed)return result('closed');let r;try{r=newRecord(s,attest(s.actor,evidence));}catch{return result('unverified');}if(!r||r.event<=lastEvent||r.startAt<lastAt-1e-8||seen.has(r.receipt))return result('unverified-or-stale');lastEvent=r.event;lastAt=r.endAt;seen.add(r.receipt);records.push(r);if(records.length>R.historyLimit){const old=records.shift();seen.delete(old.receipt);}return result('retained',{record:structuredClone(r)});}
function read(q){
 if(closed||!match(s,q)||!str(q.goal)||!anchorOk(q.anchor)||!point(q.position)||!finite(q.at)||q.anchor.seenAt>q.at||!Array.isArray(q.options)||q.options.length<1||q.options.length>R.maximumOptions||q.options.some(x=>!optionOk(x))||new Set(q.options.map(x=>JSON.stringify(x.action))).size!==q.options.length)return result('invalid-query');
 const earlier=records.filter(r=>r.endAt<q.at);let xs=[];let until=q.at;for(let i=earlier.length-1;i>=0&&xs.length<R.window;i--){const r=earlier[i];if(!sameAnchor(r.anchor,q.anchor)||r.goal!==q.goal||r.ok!==false||until-r.endAt>R.maxGapSeconds)break;xs.unshift(r);until=r.startAt;}
 if(xs.length<R.window)return result('insufficient-paid-history',{count:xs.length});const closure=dist(xs[0].start,q.anchor.position)-dist(xs.at(-1).end,q.anchor.position);if(closure>0)return result('recent-net-progress',{closure});
 // Same target AND similar local origins must have failed to close distance.
 // This is extra evidence for trying a different path/motor, not judging the
 // world inaccessible. New sightings and changed positions reopen evaluation.
 const base=q.options[0],sameBase=xs.filter(r=>same(r.action,base.action)&&relative(r.start,q.position,base.action.target)&&dist(r.start,q.anchor.position)-dist(r.end,q.anchor.position)<=1e-6);
 const signal={events:xs.map(r=>r.event),closure,paid:xs.reduce((v,r)=>v+r.paid,0),baseFailures:sameBase.map(r=>r.event)};
 if(sameBase.length<R.priorBaseFailures)return result('uncertain-no-repeated-base',{signal});
 const current=dist(q.position,q.anchor.position),options=[];
 for(const [i,x] of q.options.entries()){
  if(!i)continue;const advance=current-dist(x.action.target,q.anchor.position);if(!(advance>0)||x.cost>base.cost*R.maximumPathCostRatio)continue;
  // A previously failed route from this local context is not an untried
  // alternative; a changed motor or different first two observed legs is.
  const repeated=earlier.some(r=>sameAnchor(r.anchor,q.anchor)&&r.goal===q.goal&&r.ok===false&&same(r.action,x.action)&&relative(r.start,q.position,x.action.target));if(repeated)continue;
  const distinctMotor=x.action.type!==base.action.type,distinctPrefix=x.prefix.length>0&&base.prefix.length>0&&!same(x.prefix,base.prefix);
  if(!distinctMotor&&!distinctPrefix)continue;
  const score=advance/x.cost;options.push({i,score,advance,cost:x.cost,distinctMotor,distinctPrefix});
 }
 if(!options.length)return result('uncertain-no-viable-alternative',{signal});
 options.sort((a,b)=>b.score-a.score||a.cost-b.cost||a.i-b.i);return result('eligible-reassessment',{signal,options,index:options[0].i});
}
return Object.freeze({receive,read,inspect:()=>structuredClone(records),close(){closed=true;records.length=0;seen.clear();}});}
