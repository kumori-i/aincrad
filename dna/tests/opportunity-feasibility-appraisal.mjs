import a from 'node:assert/strict';import {appraiseOpportunityFeasibility as f} from '../experimental/opportunity-feasibility-appraisal.mjs';
import {createOwnReadinessMemory} from '../experimental/own-readiness.mjs';import {createBodyChainMemory} from '../experimental/body-chain-memory.mjs';
const s={actor:'a',session:'s',epoch:0,scene:'v'},r=createOwnReadinessMemory(s,(_,e)=>e),m=createBodyChainMemory('a','s',0,(_,x)=>x);
const batch=(t,context,available)=>({...s,t,context,rows:['one','two'].map(target=>({target,cue:'x',motor:'m',available}))});
a.equal(r.receive(batch(1,'3',true)),2);a.equal(r.receive(batch(2,'4',false)),2);
function chain(source,i,pain='none',effect='sustained'){return {...s,sourceTarget:source,sourceCue:'x',outputTarget:source,outputCue:'y',firstMotor:'m',secondMotor:'use',ingestionId:'i'+i,feedbackId:'f'+i,firstEvent:i*3+1,secondEvent:i*3+2,recognitionEvent:i*3+3,acquiredAt:i*3+.1,sampledAt:i*3+.2,recognizedAt:i*3+.3,effect,hunger:'unchanged',thirst:'easing',energy:'unchanged',pain};}
const q={...s,t:10,at:20,target:'new',cue:'x',motor:'m',context:'4',present:true,reachable:true,offered:false,bodySafe:true,protectedRank:false,body:{hunger:'content',thirst:'dry mouth',energy:'waning'}};
a.equal(f(s,q,r,m).reason,'insufficient-personal-bodily-support');a.ok(m.receive(chain('one',1)));a.equal(f(s,q,r,m).reason,'insufficient-personal-bodily-support');a.ok(m.receive(chain('two',2)));
const x=f(s,q,r,m);a.equal(x.reason,'learned-relevant-operation-not-currently-offered');a.equal(x.availability,'learned-currently-unoffered');a.equal(x.authority,false);a.deepEqual(x.potentialReliefAxes,['thirst']);a.equal(f(s,{...q,body:{...q.body,thirst:'quenched'}},r,m).reason,'learned-benefit-not-currently-needed');
a.equal(f(s,{...q,offered:true},r,m).reason,'current-optional-purpose-supported');a.equal(f(s,{...q,offered:true},r,m).disagreement,true);
a.equal(f(s,{...q,context:'3',offered:true},r,m).reason,'current-optional-purpose-supported');
a.equal(f(s,{...q,bodySafe:false},r,m).reason,'preserve-native-care-or-rank');a.equal(f(s,{...q,protectedRank:true},r,m).reason,'preserve-native-care-or-rank');
a.equal(f(s,{...q,present:false},r,m).reason,'current-opportunity-unknown');a.equal(f(s,{...q,reachable:false},r,m).reason,'current-opportunity-unknown');
a.equal(f(s,{...q,actor:'peer'},r,m).reason,'invalid-context');a.ok(m.receive(chain('three',3,'aching','discomfort')));
a.equal(f(s,q,r,m).reason,'own-observed-adverse');
console.log('Private learned readiness and independently learned current body-purpose composition guards passed');
