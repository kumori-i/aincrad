import a from 'node:assert/strict';
import {createOwnTimedExpertWindow as make,createTimedExpertModule,createModularDevelopmentalGenome} from '../experimental.mjs';
const s={actor:'a',session:'s',epoch:0,scene:'v'},H=30,names=['base','expert'];
const f=(b=.5,e=.8,context='c')=>[{name:'base',context,p:b,count:3},{name:'expert',context,p:e,count:3}];
const q=(t,source='q'+t,b=.5,e=.8,extra={})=>({...s,t,source,authority:false,observed:true,forecasts:f(b,e),...extra});
const p=(q,start=q.t+2,extra={})=>({...s,source:q.source,receipt:'r'+q.source,forecastTick:q.t,startTick:start,paid:1.5,admitted:true,authority:false,...extra});
const w=(p,y,extra={})=>({...s,source:p.source,receipt:p.receipt,startTick:p.startTick,recognizedTick:p.startTick+H,deliveredAt:p.startTick+H,complete:true,eventOccurred:y,authority:false,...extra});
const ports=()=>({forecast:(_,x)=>x,paid:(_,x)=>x,coverage:(_,x)=>x});
const m=make(s,H,names,ports());let n=0;const eq=(actual,expected)=>{a.deepEqual(actual,expected);n++;};
eq(m.inspect().history.length,0);
eq(m.paid(p(q(1))).reason,'invalid-or-unmatched-paid-receipt');
for(let i=0;i<4;i++){
 const t=i*40+1,y=i%2===0,z=q(t,'q'+i,.5,y?.9:.1),r=p(z);
 eq(m.forecast(z).selected,'base');
 if(i===0){
  eq(m.paid({...r,receipt:'',paid:0}).reason,'invalid-or-unmatched-paid-receipt');
  eq(m.paid({...r,actor:'peer'}).reason,'invalid-or-unmatched-paid-receipt');
  eq(m.paid({...r,source:'unknown'}).reason,'invalid-or-unmatched-paid-receipt');
  eq(m.paid({...r,forecastTick:t+1}).reason,'invalid-or-unmatched-paid-receipt');
 }
 eq(m.paid(r).reason,'opened-paid-observation-window');
 if(i===0){
  // External mutation cannot replace earlier stored prediction.
  z.forecasts[1].p=.01;
  eq(m.resolve(w(r,y,{deliveredAt:r.startTick+H-1})).reason,'invalid-or-early-observation-window');
  eq(m.resolve(w(r,y,{receipt:'other'})).reason,'invalid-or-early-observation-window');
  eq(m.resolve(w(r,y,{recognizedTick:r.startTick+H+1})).reason,'invalid-or-early-observation-window');
  eq(m.resolve(w(r,y,{complete:false,eventOccurred:false})).reason,'invalid-or-early-observation-window');
  const alternate=q(t+3,'another');
  eq(m.forecast(alternate).selected,'base');
  eq(m.paid(p(alternate)).reason,'overlapping-or-unresolved-window');
  eq(m.inspect().history.length,0);
 }
 eq(m.resolve(w(r,y)).reason,'retained-own-expert-calibration');
 if(i===0)eq(m.inspect().history[0].forecasts[1].p,.9);
}
const z=q(170);eq(m.forecast(z).selected,'expert');eq(m.forecast(z).reason,'invalid-or-stale-forecast');eq(m.inspect().history.length,4);
const partial=p(z);
eq(m.paid(partial).reason,'opened-paid-observation-window');
eq(m.resolve(w(partial,null,{complete:false})).reason,'incomplete-window-unscored');eq(m.inspect().history.length,4);
eq(m.forecast(q(205,'new',.5,.8,{forecasts:f(.5,.8,'different')})).selected,'base');
// Scope and attestation guards, including no future/unobserved truth.
for(const extra of [{actor:'peer'},{session:'other'},{epoch:1},{scene:'cave'},{authority:true},{observed:false}])eq(m.forecast(q(210,'bad',.5,.9,extra)).reason,'invalid-or-stale-forecast');
const blocked=make(s,H,names,{...ports(),forecast:()=>null});
eq(blocked.forecast(q(1)).reason,'unattested-forecast');
const denied=make(s,H,names,{...ports(),paid:()=>null});denied.forecast(q(1));eq(denied.paid(p(q(1))).reason,'unattested-paid-receipt');
const noCover=make(s,H,names,{...ports(),coverage:()=>null});noCover.forecast(q(1));noCover.paid(p(q(1)));eq(noCover.resolve(w(p(q(1)),true)).reason,'unattested-observation-window');eq(noCover.inspect().history.length,0);
m.close();eq(m.inspect().history.length,0);eq(m.forecast(q(300)).reason,'invalid-or-stale-forecast');
// Developmental composition: current individual's streams remain separate
// from peers, different channels/horizons and different scenes. Retire
// actual private state without injecting inherited learned records.
const config={categories:['observed','unresolved'],attestOutcome:(_,x)=>x.record,createProofPort:s=>({scope:s,close(){}}),createLifetimePort:(s,outcome)=>({scope:s,outcome,close(){}}),createBodyPort:(s,make)=>{const m=make((_,r)=>r);return {memory:m,close(){m.close();}}}};
const streams=[{channel:'axis-1',horizonTicks:H,names},{channel:'axis-2',horizonTicks:H,names},{channel:'axis-1',horizonTicks:60,names}];
for(const invalid of [[],[streams[0],streams[0]],[{...streams[0],names:['dup','dup']}],[{...streams[0],horizonTicks:0}]]){a.throws(()=>createTimedExpertModule(invalid,ports),TypeError);n++;}
const G=createModularDevelopmentalGenome(config,{modules:[createTimedExpertModule(streams,ports)]});
const life=G.open({actor:'a',session:'s',epoch:0}),peer=G.open({actor:'b',session:'s2',epoch:0}),v=life.lifetime.timedExpert.get(s),own=v.get('axis-1',H),other=v.get('axis-2',H),long=v.get('axis-1',60),cave=life.lifetime.timedExpert.get({...s,scene:'cave'}).get('axis-1',H);
const bscope={actor:'b',session:'s2',epoch:0,scene:'v'},b=peer.lifetime.timedExpert.get(bscope).get('axis-1',H);
eq(own.forecast(q(1)).selected,'base');eq(own.paid(p(q(1))).reason,'opened-paid-observation-window');eq(own.resolve(w(p(q(1)),true)).reason,'retained-own-expert-calibration');eq(own.inspect().history.length,1);
for(const x of [other,long,cave,b])eq(x.inspect().history.length,0);
eq(b.forecast(q(2)).reason,'invalid-or-stale-forecast');eq(v.get('axis-9',H),null);eq(v.get('axis-1',20),null);
eq(life.lifetime.timedExpert.get(bscope),null);eq(v.get('axis-1',H)===own,true);
eq(G.retire('a'),true);eq(own.inspect().closed,true);eq(own.inspect().history.length,0);eq(v.get('axis-1',H),null);
const newer=G.open({actor:'a',session:'s3',epoch:1});eq(newer.lifetime.timedExpert.get({...s,session:'s3',epoch:1}).get('axis-1',H).inspect().history.length,0);
G.dispose();eq(b.inspect().closed,true);
console.log(n+' private timed forecast binding, actual receipts, complete sensory horizons, overlap, uncertainty and developmental privacy checks passed');
