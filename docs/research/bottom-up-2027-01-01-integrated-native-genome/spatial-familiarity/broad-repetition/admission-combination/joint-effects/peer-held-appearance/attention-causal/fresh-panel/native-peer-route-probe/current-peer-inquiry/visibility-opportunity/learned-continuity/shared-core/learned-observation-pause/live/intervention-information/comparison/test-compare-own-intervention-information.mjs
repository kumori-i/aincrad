import a from 'node:assert/strict';import {compareOwnInterventionInformation as compare} from './compare-own-intervention-information.mjs';
const v=(action,p,t)=>({reason:'own-intervention-information-estimate',authority:false,uncertain:true,action,context:{coarse:'a',fine:'b'},specific:{p,count:3},coarse:{p,count:4},meanElapsedActionSeconds:t,historySaturated:false}),b=v('move',.2,5),c=v('inspect',.5,3),o={protectedChoice:false,knownUseful:false,nativeGap:.5};let n=0;const eq=(a0,b0)=>{a.deepEqual(a0,b0);n++;};
let z=compare(b,c,o);eq(z.reason,'candidate-own-information-dominance');eq(z.level,'specific');eq(z.authority,false);
eq(compare({...b,specific:{p:.2,count:1}},c,o).level,'coarse');
eq(compare({...b,specific:{p:.2,count:1},coarse:{p:.2,count:1}},c,o).reason,'insufficient-comparable-context');
eq(compare(b,v('inspect',.5,6),o).reason,'no-own-information-time-dominance');eq(compare(b,v('inspect',.1,2),o).reason,'no-own-information-time-dominance');eq(compare(b,v('inspect',.2,2),o).reason,'no-own-information-time-dominance');
eq(compare(b,c,{...o,protectedChoice:true}).reason,'preserve-native-or-body-priority');eq(compare(b,c,{...o,knownUseful:true}).reason,'preserve-native-or-body-priority');eq(compare(b,c,{...o,nativeGap:1.51}).reason,'preserve-native-or-body-priority');eq(compare(b,c,{...o,nativeGap:-.1}).reason,'preserve-native-or-body-priority');
eq(compare(b,{...c,action:'move'},o).reason,'no-comparable-prior-own-actions');eq(compare(b,{...c,context:{coarse:'other',fine:'b'}},o).reason,'no-comparable-prior-own-actions');eq(compare(b,{...c,historySaturated:true},o).reason,'incomplete-private-history');eq(compare(b,null,o).reason,'no-comparable-prior-own-actions');
console.log(n+' own intervention comparison uncertainty/priority guards passed');
