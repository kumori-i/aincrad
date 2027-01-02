import {sharedPrerequisiteInquiry} from './shared-prerequisite-inquiry.mjs';
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function nativePrerequisiteChoice(q,forecasts){
 const current=d(q.position,q.anchor.position),options=q.options.map(x=>({initial:x.initialMotor,cost:x.cost,progress:current-d(x.action.target,q.anchor.position)}));
 return sharedPrerequisiteInquiry({options,forecasts});
}
