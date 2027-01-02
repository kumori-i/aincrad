// Compose two learned mechanisms without specific terrain, motor or goal
// labels. Each future local state is a HYPOTHESIS conditioned on arriving;
// later body changes/hidden obstacles and continuation are uncertain.
export const OBSERVED_PLAN_RULES=Object.freeze({maxWaypoints:128});
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),str=x=>typeof x==='string'&&x.length>0,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function observedPlanExpectation(plan,forecastYield,forecastArrival){
 const no=reason=>({reason,authority:false,uncertain:true,segments:[],estimatedPaidSeconds:null});
 if(!plan||!Number.isFinite(plan.at)||!point(plan.start)||!str(plan.ground)||!str(plan.motor)||!plan.body||!Array.isArray(plan.waypoints)||!plan.waypoints.length||plan.waypoints.length>OBSERVED_PLAN_RULES.maxWaypoints||plan.waypoints.some(x=>!x||!point(x.point)||x.terrain!==null&&!str(x.terrain)||(x.terrain===null)!==(x.observedAt===null)||x.observedAt!==null&&(!Number.isFinite(x.observedAt)||x.observedAt>plan.at))||typeof forecastYield!=='function'||typeof forecastArrival!=='function')return no('invalid-observed-plan');
 let start=plan.start,ground=plan.ground,total=0,complete=true;const segments=[];
 for(const [index,w] of plan.waypoints.entries()){
  const length=dist(start,w.point);if(!Number.isFinite(length))return no('invalid-observed-plan');if(!length){segments.push({index,start,target:w.point,length:0,ground,terrain:w.terrain,estimatedPaidSeconds:0,reason:'duplicate-waypoint'});start=w.point;continue;}
  const context={at:plan.at,motor:plan.motor,ground:ground??plan.ground,terrain:w.terrain,body:plan.body,start,target:w.point};
  // Motor-only prior has no ground dependency; a guessed ground must
  // never enter the contextual estimate when sensory forecast abstains.
  const f=forecastYield(context),validMeans=m=>m&&Number.isFinite(m.rate)&&Number.isFinite(m.usefulYield),estimate=ground!==null&&w.terrain!==null&&f?.authority===false&&f.percept?.supported&&validMeans(f.percept.means)?f.percept.means:null;
  const baseline=f?.authority===false&&f.motor?.supported&&validMeans(f.motor.means)?f.motor.means:null;
  const candidateSeconds=estimate&&estimate.rate>0?length/estimate.rate:null,estimatedPaidSeconds=Number.isFinite(candidateSeconds)?candidateSeconds:null;
  if(estimatedPaidSeconds===null)complete=false;else total+=estimatedPaidSeconds;
  let arrival=null,nextGround=null;
  if(ground!==null&&w.terrain!==null){arrival=forecastArrival({at:plan.at,target:JSON.stringify(w.point),cue:w.terrain,from:ground});if(arrival?.authority===false&&str(arrival.cue?.label))nextGround=arrival.cue.label;}
  segments.push({index,start,target:w.point,length,ground,terrain:w.terrain,estimate,baseline,estimatedPaidSeconds,arrival:arrival?{cue:arrival.cue,context:arrival.context}:null,nextGround,reason:!ground?'unknown-arrival-context':!estimate?'insufficient-prior-paid-context':estimatedPaidSeconds===null?'prior-nonpositive-net-progress':'tentative-physical-effort-forecast'});
  start=w.point;ground=nextGround;
 }
 return {reason:complete?'conditional-entire-plan-estimate':'partial-conditional-plan-estimate',authority:false,uncertain:true,assumesArrivalAndComparableBody:true,segments,estimatedPaidSeconds:complete?total:null};
}
