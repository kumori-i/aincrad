// Exercise actual exported mechanisms in the existing developmental factory.
// Scene supplied by the test host; no shared state or initialized knowledge.
import a from 'node:assert/strict';
import {createModularDevelopmentalGenome as make,createVisibleLocationFamiliarity,createPeerVisibleLocationVisit} from '../experimental.mjs';
const scene='unit-world',sc=s=>({...s,scene});
const options={categories:['unchanged','changed'],attestOutcome:(_,r)=>r.record,createProofPort:s=>({scope:s,close(){}}),createLifetimePort:s=>({scope:s,close(){}}),createBodyPort:(s,make)=>{const memory=make((_,r)=>r);return {memory,close(){memory.close();}}}};
const g=make(options,{modules:[{id:'spatialObservation',requires:['location','peerLocation'],create:({scope,dependencies})=>Object.freeze({query(q){return {own:dependencies.location.query(q),observed:dependencies.peerLocation.query(q),authority:false};},close(){}})},{id:'location',requires:[],create:({scope})=>createVisibleLocationFamiliarity(sc(scope))},{id:'peerLocation',requires:[],create:({scope})=>createPeerVisibleLocationVisit(sc(scope))}]});
const A={actor:'aster',session:'a',epoch:0},M={actor:'mira',session:'m',epoch:0},x=g.open(A),y=g.open(M);let n=0;const eq=(x,y)=>{a.deepEqual(x,y);n++;};
eq(x.lifetime.extensions.ids(),['location','peerLocation','spatialObservation']);a.notEqual(x.lifetime.location,y.lifetime.location);a.notEqual(x.lifetime.peerLocation,y.lifetime.peerLocation);eq(x.lifetime.location.inspect().length,0);eq(y.lifetime.peerLocation.inspect().length,0);
const c={id:'feature',position:{x:100,y:0},appearance:{shape:'form',texture:'rough',color:'gray'},motion:'still'};
const f=(s,t,p,peer)=>({...sc(s),t,at:t/60,position:{x:p,y:0},awake:true,cues:[c],peer});
for(const [t,p] of [[15,45],[30,75],[45,100]]){const ax=f(A,t,p,{id:'mira',position:{x:0,y:0}}),my=f(M,t,0,{id:'aster',position:{x:p,y:0}});x.lifetime.location.receive(ax);x.lifetime.peerLocation.receive(ax);y.lifetime.location.receive(my);y.lifetime.peerLocation.receive(my);}
const q=(s,t,p)=>({...sc(s),t,at:t/60,position:{x:p,y:0}});
const aq=x.lifetime.spatialObservation.query(q(A,46,100)),mq=y.lifetime.spatialObservation.query(q(M,46,0));
eq(aq.own.candidates.length,0);eq(aq.observed.candidates.length,0);eq(mq.own.candidates[0].id,'feature');eq(mq.observed.candidates[0].id,'feature');eq(mq.observed.candidates[0].peer,'aster');eq(mq.authority,false);
eq(x.lifetime.peerLocation.inspect().length,0);eq(y.lifetime.peerLocation.inspect().length,1);eq(y.lifetime.location.inspect()[0].nearTick,null);eq(x.lifetime.location.inspect()[0].nearTick,30);
eq(x.lifetime.spatialObservation.query(q(M,46,0)).observed.candidates.length,0);
const next=g.open({...M,epoch:1});eq(y.lifetime.extensions.ids(),[]);eq(y.lifetime.location.inspect().length,0);eq(y.lifetime.peerLocation.inspect().length,0);eq(next.lifetime.location.inspect().length,0);eq(next.lifetime.peerLocation.inspect().length,0);eq(x.lifetime.location.inspect()[0].nearTick,30);g.dispose();eq(x.lifetime.location.inspect().length,0);
console.log(n+' actual exported spatial module assembly and independent lifetime isolation checks passed');
