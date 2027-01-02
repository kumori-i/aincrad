// Host adapter: project actually offered native paths into a generic
// sequence of prerequisite identities. Translate diagnostic keys back
// for the unchanged native proof format. No new action or cost.
import {arbitrateObservedPlans} from './observed-plan-arbitration.mjs';
export const SAME_ENDPOINT_PLAN_RULES=Object.freeze({maximumTotalRatio:.75,maxSharedPrefixFraction:.5,maxOptions:15});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),nonzero=p=>p.waypoints.map((w,index)=>({point:w.point,index})).filter((w,i,arr)=>!i||!same(w.point,arr[i-1].point));
export function sameEndpointRouteChoice(args={}){
 const {options,forecasts,bodySafe,recentNetProgress,maximumFirstSeconds,baseLocal}=args;
 if(!Array.isArray(options)||!Array.isArray(forecasts)||options.length!==forecasts.length)return {reason:'invalid-menu-or-body',index:0,authority:false,uncertain:true};
 const abstract=options.map((o,i)=>({goal:JSON.stringify(o.action),baseline:o.origin==='native',attested:forecasts[i]?.authority===false&&!!o.action?.target&&(i===0||!same(o.path,options[0].path)),estimatedPaidSeconds:forecasts[i]?.estimatedPaidSeconds,steps:nonzero(o.observedPlan).map(w=>({key:JSON.stringify(w.point),paid:forecasts[i]?.segments?.find(y=>y.index===w.index)?.estimatedPaidSeconds}))}));
 const result=arbitrateObservedPlans({options:abstract,bodySafe,recentNetProgress,maximumFirstSeconds,basePrefixConflict:['local-warning','local-blocked','local-conflicting'].includes(baseLocal?.reason)});
 result.reason=({'unknown-current-plan':'unknown-current-route','no-supported-same-goal-plan':'no-supported-same-endpoint-route','eligible-same-goal-reassessment':'eligible-same-endpoint-route-reassessment'})[result.reason]??result.reason;
 if(result.options)result.options=result.options.map(o=>({...o,baseNext:JSON.parse(o.baseNext),alternateNext:JSON.parse(o.alternateNext),origin:options[o.index].origin}));
 return result;
}
