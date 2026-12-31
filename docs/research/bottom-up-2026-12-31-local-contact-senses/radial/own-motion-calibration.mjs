// Caller supplies the scoped, actor-owned and receipt-attested prior memory.
// The helper makes no new records and does not select an action.
const distance=(a,b)=>Math.sqrt(a.reduce((t,v,i)=>t+(v-b[i])**2,0)/a.length);
export function calibrateOwnMotion(prediction,prior,begin){
 if(!prediction?.label||prediction.reason!=='tentative-own-motion-match')return prediction;
 if(!Array.isArray(prior)||!Number.isSafeInteger(begin)||!Number.isFinite(prediction.distance)||prediction.distance<0)return {label:null,reason:'no-calibration'};
 const rows=prior.filter(e=>e.label===prediction.label&&Number.isSafeInteger(e.event)&&Number.isSafeInteger(e.end)&&e.end<begin&&Array.isArray(e.vector)&&e.vector.length&&e.vector.every(Number.isFinite));
 const unique=[...new Map(rows.map(e=>[e.event,e])).values()];
 if(unique.length<2||unique.some(e=>e.vector.length!==unique[0].vector.length))return {label:null,reason:'insufficient-own-variation',events:unique.map(e=>e.event)};
 const bound=Math.max(...unique.map(a=>Math.min(...unique.filter(b=>b.event!==a.event).map(b=>distance(a.vector,b.vector)))));
 if(!Number.isFinite(bound))return {label:null,reason:'no-calibration'};
 const evidence={bound,events:unique.map(e=>e.event),distance:prediction.distance};
 if(prediction.distance>bound+1e-12)return {label:null,reason:'outside-own-variation',...evidence};
 return {...prediction,calibration:evidence};
}
