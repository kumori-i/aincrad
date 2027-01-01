// Read-only conservative classification of whether the existing digestion
// equations could emit ANY further per-ingestion feedback. This is NOT
// authority to delete a record, stop physical digestion or bypass a limit.
const EPS=1e-8,nonneg=x=>Number.isFinite(x)&&x>=0;
export function classifyDigestiveEvidence(input,profile){
 const pending=reason=>({closed:false,reason,physicalMustRemain:true,authority:false});
 if(!input||!profile||!['massKg','basalKcalPerDay','waterMlPerDay'].every(k=>nonneg(profile[k])&&profile[k]>0)||
 !['remainingMassGrams','remainingKcal','remainingWaterMl','absorbedKcal','absorbedWaterMl','harm','toxicity'].every(k=>nonneg(input[k]))||input.toxicity>1||
 !['feedbackSent','sustenanceFeedbackSent','waterFeedbackSent'].every(k=>typeof input[k]==='boolean'))return pending('invalid-or-unknown');
 if(input.feedbackSent)return {closed:true,reason:'terminal-feedback-already-emitted',physicalMustRemain:true,authority:false};
 // Conservative upper bound on any possible future effect regardless of
 // subsequent available energy/water space, health, or digestion timing.
 const maximumHarm=input.harm+input.toxicity*input.remainingMassGrams/Math.max(1,profile.massKg)*.4;
 if(maximumHarm>.01-EPS)return pending('possible-future-adverse');
 const maximumEnergy=input.absorbedKcal+input.remainingKcal;
 if(!input.sustenanceFeedbackSent&&maximumEnergy>=profile.basalKcalPerDay*.001-EPS)return pending('possible-future-sustained');
 const maximumWater=input.absorbedWaterMl+input.remainingWaterMl;
 if(!input.waterFeedbackSent&&maximumWater>=profile.waterMlPerDay*.002-EPS)return pending('possible-future-water');
 if(!input.sustenanceFeedbackSent&&!input.waterFeedbackSent)return pending('terminal-no-noticeable-change-still-possible');
 return {closed:true,reason:'all-remaining-feedback-impossible',physicalMustRemain:true,authority:false};
}
