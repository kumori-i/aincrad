// Research-only, innate outward posture mapping. Body-relative numeric
// kinematic axes; no semantic label in the visible/proprioceptive port.
export const EXPRESSION_RULES=Object.freeze({minDelta:.08,minCosine:.95,minMargin:.10,limit:32,minOwnRelief:2,minOwnConcern:2});
const reflex=Object.freeze({
 predictionSurprise:[-.18,.24,.20,-.15,.09,-.08],
 controlDiscrepancy:[.18,.13,-.04,.10,.28,.08],
 bodilyRelief:[-.10,-.22,.16,-.22,-.10,-.24],
 bodilyConcern:[.24,.22,-.24,.23,-.03,.25]
});
export function projectAppraisalPose(state){
 if(!state||Object.keys(reflex).some(k=>!Number.isFinite(state[k])||state[k]<0||state[k]>1))return null;
 return Array.from({length:6},(_,i)=>Object.entries(reflex).reduce((sum,[k,v])=>sum+state[k]*v[i],0));
}
export const poseDelta=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===6&&b.length===6&&a.every(Number.isFinite)&&b.every(Number.isFinite)?b.map((x,i)=>x-a[i]):null;
export const poseNorm=a=>Array.isArray(a)&&a.length===6&&a.every(Number.isFinite)?Math.hypot(...a):0;
