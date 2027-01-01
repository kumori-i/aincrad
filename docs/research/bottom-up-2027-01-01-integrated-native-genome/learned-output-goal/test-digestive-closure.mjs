import a from 'node:assert/strict';import {classifyDigestiveEvidence} from './digestive-evidence-closure.mjs';
const p={massKg:70,basalKcalPerDay:2400,waterMlPerDay:2100},r={remainingMassGrams:10,remainingKcal:0,remainingWaterMl:1,absorbedKcal:0,absorbedWaterMl:5,harm:0,toxicity:0,feedbackSent:false,sustenanceFeedbackSent:false,waterFeedbackSent:true};
let n=0;const eq=(x,y)=>{a.deepEqual(x,y);n++;},go=(x=r,p0=p)=>classifyDigestiveEvidence(x,p0);
eq(go().closed,true);eq(go().physicalMustRemain,true);eq(go().authority,false);
eq(go({...r,remainingKcal:2.4}).reason,'possible-future-sustained');eq(go({...r,remainingKcal:2.39}).closed,true);
eq(go({...r,remainingWaterMl:4.2,absorbedWaterMl:0,sustenanceFeedbackSent:true,waterFeedbackSent:false}).reason,'possible-future-water');
eq(go({...r,harm:.009,toxicity:1,remainingMassGrams:1}).reason,'possible-future-adverse');
eq(go({...r,harm:.01}).reason,'possible-future-adverse');eq(go({...r,waterFeedbackSent:false,absorbedWaterMl:0}).reason,'terminal-no-noticeable-change-still-possible');
eq(go({...r,feedbackSent:true,remainingKcal:100,toxicity:1}).closed,true);eq(go({...r,feedbackSent:true}).physicalMustRemain,true);
for(const bad of [null,{...r,remainingMassGrams:-1},{...r,remainingKcal:NaN},{...r,remainingWaterMl:Infinity},{...r,absorbedKcal:-1},{...r,absorbedWaterMl:-1},{...r,harm:-1},{...r,toxicity:1.1},{...r,feedbackSent:'true'},{...r,sustenanceFeedbackSent:undefined},{...r,waterFeedbackSent:1}]){eq(go(bad).closed,false);eq(go(bad).authority,false);}
eq(go(r,null).closed,false);eq(go(r,{...p,massKg:0}).closed,false);eq(go(r,{...p,basalKcalPerDay:NaN}).closed,false);
const before=JSON.stringify(r);go(r);eq(JSON.stringify(r),before);
console.log(n+' digestive evidence closure safeguards passed');
