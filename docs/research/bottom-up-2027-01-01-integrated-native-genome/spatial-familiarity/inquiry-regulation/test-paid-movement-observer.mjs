import a from 'node:assert/strict';
import {enableResearchPaidMovement as enable,beginResearchPaidMovement as begin,noteResearchPaidMovement as note,finishResearchPaidMovement as finish,drainResearchPaidMovement as drain} from './research-paid-movement.js';
let count=0;
const eq=(x,y)=>{a.deepEqual(x,y);count++;};
const t=(fn)=>{a.throws(fn);count++;};
function fixture(capacity=8){
 const p={x:0,y:0},n={id:'aster',mode:'discovery',epoch:0,scene:'valley',position:{...p},elapsed:0,memory:{},discovery:{},physiology:{},active:null},e={ecology:{}},w={fundedAdvance:true};
 enable(n,{capacity});return {n,e,w};
}
function start(f){
 const n=f.n,a={request:{type:'move',target:{x:80,y:0}},startPosition:{...n.position},startedAt:n.elapsed};n.active=a;begin(n,a,f.e,f.w);return a;
}
function step(f,v,override={}){
 const n=f.n;n.elapsed+=1;const before={...n.position};n.position.x+=v;
 note(n,n.active,f.e,f.w,override.funded??.5,{paidSeconds:override.paid??.5,inputDx:override.inputDx??v,inputDy:0},before,1);
}
function end(f,active,n=1){
 f.n.active=null;finish(f.n,active,active.request,{ok:false,code:'ROUTE_BLOCKED'},{id:n},f.w);
 return drain(f.n);
}
let f=fixture(),act=start(f);step(f,10);step(f,0);let d=end(f,act);eq(d.rows.length,1);eq(d.rows[0].paidSeconds,1);eq(d.rows[0].propelledDistance,10);eq(d.rows[0].fundedCalls,2);eq(d.rows[0].code,'ROUTE_BLOCKED');eq(d.stats.invalid,{});eq(drain(f.n).rows,[]);
f=fixture();act=start(f);step(f,2,{funded:0,paid:0,inputDx:0});d=end(f,act);eq(d.rows[0].paidSeconds,0);eq(d.rows[0].propelledDistance,0);eq(d.rows[0].netDuringFundedDistance,2);
f=fixture();act=start(f);step(f,1,{funded:.2,paid:.3});d=end(f,act);eq(d.rows,[]);eq(d.stats.invalid,{'invalid-funded-step':1});
f=fixture();act=start(f);step(f,2,{funded:0,paid:0});d=end(f,act);eq(d.rows,[]);eq(d.stats.invalid,{'invalid-funded-step':1});
f=fixture();act=start(f);f.n.epoch++;step(f,2);d=end(f,act);eq(d.rows,[]);eq(d.stats.invalid,{'invalid-funded-step':1});
f=fixture();act=start(f);act.request.target.x=90;step(f,1);d=end(f,act);eq(d.rows,[]);
f=fixture();act=start(f);step(f,1);f.e.ecology={};d=end(f,act);eq(d.rows,[]);eq(d.stats.invalid,{'invalid-completion':1});
f=fixture();act=start(f);step(f,1);f.n.physiology={};d=end(f,act);eq(d.rows,[]);
f=fixture();act=start(f);step(f,1);f.n.active=null;d=drain(f.n);eq(d.rows,[]);eq(d.stats.invalid,{'uncaptured-active-change':1});
f=fixture();act=start(f);step(f,1);d=end(f,act,'untrusted-id');eq(d.rows,[]);
f=fixture();act=start(f);step(f,1);f.n.active=null;finish(f.n,act,{...act.request},{ok:false,code:'ROUTE_BLOCKED'},{id:3},f.w);eq(drain(f.n).rows,[]);
f=fixture();act=start(f);step(f,1);t(()=>enable(f.n));eq(drain({}),null);
f=fixture(1);act=start(f);step(f,1);f.n.active=null;finish(f.n,act,act.request,{ok:true,code:'ARRIVED'},{id:1},f.w);act=start(f);step(f,1);d=end(f,act,2);eq(d.rows.length,1);eq(d.stats.finished,2);eq(d.stats.dropped,1);
console.log(count+' exact native payment, identity, censoring and bounded observation assertions passed');
