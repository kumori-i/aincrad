import a from 'node:assert/strict';import {attestReachEnvelope as check} from '../experimental.mjs';
const cfg={reach:80,maxRelativeSpeed:100,maxGapSeconds:.25},s=(at,x,y=0)=>({at,relative:{x,y}}),good=[s(0,1),s(.25,12),s(.5,25)];
const r=check(good,cfg);a(r.ok);a.equal(r.reachUpperBound,37.5);a.equal(check([s(0,70),s(.25,70),s(.5,70)],cfg).reason,'uncertain-between-samples');
a.equal(check([s(0,1),s(.25,60),s(.5,61)],cfg).reason,'unbounded-relative-motion');
a.equal(check([s(0,1),s(.26,2),s(.5,3)],cfg).reason,'missing-or-stale-observation');
a.equal(check([s(0,1),s(.25,81),s(.5,3)],cfg).reason,'observed-outside-reach');a.equal(check([s(0,1),s(0,1),s(.25,2)],cfg).reason,'missing-or-stale-observation');
a.equal(check([s(0,1),s(.25,2)],cfg).reason,'bad-envelope-contract');a.equal(check(good,{...cfg,maxRelativeSpeed:0}).reason,'bad-envelope-contract');
a.equal(check([s(0,1),{at:.25,relative:{x:NaN,y:0}},s(.5,3)],cfg).reason,'bad-relative-observation');
console.log('Conservative sampled reach envelope, gap, discontinuity, and uncertain range guards passed.');
