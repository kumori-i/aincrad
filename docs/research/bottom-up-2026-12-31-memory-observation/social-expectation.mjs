// Tentative observational prior only. Never merge other-agent state into
// individual firsthand experience or use a private peer outcome label.
export const SOCIAL_EXPECTATION_RULES=Object.freeze({maxAgeTicks:3600,sourceWeight:.25,maxSources:4,priorMass:3});
export function tentativeSocialExpectation(q,t,own,categories,signals,category='observed-nondetachment'){
 const h=own?.hierarchical,ix=Array.isArray(categories)?categories.indexOf(category):-1;
 if(ix<0||!q||!Number.isFinite(q.at)||!Number.isSafeInteger(t)||!h||!Number.isInteger(h.specificCount)||h.specificCount<0||!Array.isArray(h.probabilities)||h.probabilities.length!==categories.length||h.probabilities.some(x=>!Number.isFinite(x)||x<=0)||Math.abs(h.probabilities.reduce((s,x)=>s+x,0)-1)>1e-9)return null;
 const earlier=(signals??[]).filter(o=>o.observer===q.actor&&typeof o.peer==='string'&&o.peer!==q.actor&&typeof o.source==='string'&&Number.isSafeInteger(o.t)&&o.epoch===q.epoch&&o.scene===q.scene&&o.cue===q.cue&&o.motor===q.motor&&o.source!==q.target&&o.effect==='no-visible-detachment-or-custody'&&o.provenance==='tentative-observation'&&o.t<t&&t-o.t<=SOCIAL_EXPECTATION_RULES.maxAgeTicks&&o.at<q.at);
 const sources=[...new Map(earlier.sort((a,b)=>a.t-b.t).map(o=>[o.source,o])).values()].sort((a,b)=>b.t-a.t).slice(0,SOCIAL_EXPECTATION_RULES.maxSources);
 const weight=sources.length*SOCIAL_EXPECTATION_RULES.sourceWeight,mass=SOCIAL_EXPECTATION_RULES.priorMass+h.specificCount;
 const probabilities=weight?h.probabilities.map((x,i)=>(mass*x+(i===ix?weight:0))/(mass+weight)):[...h.probabilities];
 return {probabilities,weight,sources:structuredClone(sources),ownSpecificCount:h.specificCount,tentative:true};
}
