// Portable arithmetic for an expected change of learned prediction,
// not a reward, particular target or world-specific effect label.
export const LEARNING_PROGRESS_RULES=Object.freeze({minimumGain:.003,ratio:1.25,priorMass:3});
export function expectedPredictiveChange(probabilities,mass){
 if(!Array.isArray(probabilities)||probabilities.length<2||probabilities.some(x=>!Number.isFinite(x)||x<=0||x>=1)||Math.abs(probabilities.reduce((s,x)=>s+x,0)-1)>1e-9||!Number.isFinite(mass)||mass<=0)return null;
 // Predictive posterior mean after one categorical observation.
 return probabilities.reduce((total,weight,i)=>{
  const next=probabilities.map((x,k)=>(mass*x+Number(k===i))/(mass+1));
  return total+weight*next.reduce((v,x,k)=>v+x*Math.log(x/probabilities[k]),0);
 },0);
}
