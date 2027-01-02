import a from 'node:assert/strict';import {visibleReliefWindow,qualifyVisibleReliefContinuity} from '../experimental/visible-relief-continuity.mjs';
const s={actor:'a',session:'s',epoch:0,scene:'z'},q={...s,peer:'b',at:100,sensorUncertainty:.25},z={reason:'tentative-cue-delayed-visible-source',authority:false,guaranteed:false,candidate:{target:'x',witnesses:[{axes:[{forecast:{supported:true,earliest:10,latest:20}}]}]}},w=visibleReliefWindow(q,z),v={...s,peer:'b',...w,at:q.at,expected:40,visible:40,complete:true};
a.deepEqual(w,{from:79.75,to:90.25});a.equal(qualifyVisibleReliefContinuity(s,q,z,v,(_,r)=>r).reason,'tentative-continuous-visible-source');
a.equal(qualifyVisibleReliefContinuity(s,q,z,{...v,visible:39,complete:false},(_,r)=>r).reason,'interrupted-sampled-peer-visibility');
a.equal(qualifyVisibleReliefContinuity(s,q,z,{...v,actor:'b'},(_,r)=>r).reason,'unverified-observer-coverage');
a.equal(qualifyVisibleReliefContinuity(s,q,{...z,reason:'candidate-with-unresolved-other-sources'},v,(_,r)=>r).reason,'unresolved-source-hypothesis');
console.log('Visible source continuity guard: local learned window, exact private observation proof, gap and unresolved candidate checks passed.');
