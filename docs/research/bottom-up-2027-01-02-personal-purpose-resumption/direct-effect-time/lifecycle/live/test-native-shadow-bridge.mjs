import a from 'node:assert/strict';
import path from 'node:path';import {pathToFileURL} from 'node:url';
import {createNativeTimingReliabilityBridge} from './host/native-timing-reliability-bridge.mjs';
const {createModularDevelopmentalGenome}=await import(pathToFileURL(path.join(path.resolve(process.argv[2]),'modular-developmental-genome.mjs')));
const b=createNativeTimingReliabilityBridge(),G=createModularDevelopmentalGenome({categories:['observed','unresolved'],attestOutcome:(_,x)=>x.record,createProofPort:s=>({scope:s,close(){}}),createLifetimePort:(s,outcome)=>({scope:s,outcome,close(){}}),createBodyPort:(s,make)=>{const m=make((_,r)=>r);return {memory:m,close(){m.close();}}}},{modules:b.modules});
const scope=new Map([['a',G.open({actor:'a',session:'s',epoch:0}).scope]]),n={id:'a',scene:'v',epoch:0,lifecycle:'AWAKE'},agents=[n],s={...scope.get('a'),scene:'v'},rows=[],receipts=[],feedback=[];
const times=[1,100,200,300,2100,2200],samples=times.map((t,i)=>({t,at:t/60,target:'o'+i,scope:s,action:{type:'sample',targetId:'o'+i},cue:'cue',detail:'dot',body:{hunger:'content',thirst:'quenched',energy:'waning'},view:{inventory:['o'+i]}}));
for(let t=0;t<=2300;t++){
 for(const [i,q] of samples.entries()){
  const token={actor:'a',session:'s',epoch:0,sequence:i+1},eventId=i+10;
  if(t===q.t){
   b.forecast(G,q);
   rows.push({t,row:{kind:'request',token,start:{at:q.at}}},{t,row:{kind:'dispatch-return',token,admitted:true,threw:false,normalizedRequest:q.action}});
  }
  if(t===q.t+20){
   const receipt={kind:'completion',token,eventId,request:q.action,link:'exact-active-or-synchronous-request',end:{at:t/60},result:{ok:true,durationSeconds:.3,ingestionId:'i'+i}};
   rows.push({t,row:receipt});receipts.push({t,actor:'a',request:q.action,event:eventId,receipt});
  }
  if(t===q.t+50)feedback.push({t,actor:'a',epoch:0,authentic:true,feedback:{id:'f'+i,ingestionId:'i'+i,actionId:eventId,objectId:q.target,at:t/60,hunger:'easing',energy:'easing',thirst:'unchanged',effect:'sustained',pain:'none'}});
 }
 b.advance(G,t,agents,scope,rows,receipts,feedback,()=>true);
}
const events=b.events,all=k=>events.filter(x=>x.kind===k);
a.equal(all('forecast').length,6);a.equal(all('paid').length,6);a.equal(all('feedback').length,6);
a.ok(all('forecast').slice(2).some(x=>x.choices.some(c=>c.paired)));
a.ok(all('paid').some(x=>x.opened.some(c=>c.result.reason==='opened-paid-observation-window')));
a.ok(all('paid').some(x=>x.opened.some(c=>c.result.reason==='overlapping-or-unresolved-window')));
a.ok(all('mature').some(x=>x.record.complete&&x.record.eventOccurred&&x.observedTicks===x.horizon*60));
a.ok(b.finish()[0].experts.some(x=>x.history.length>0));
const prior=G.get('a').lifetime.timedExpert.get(s);G.retire('a');scope.set('a',G.open({actor:'a',session:'s2',epoch:1}).scope);n.epoch=1;
b.advance(G,2301,agents,scope,rows,receipts,feedback,()=>true);
a.ok(all('retired-window').length>0);a.equal(prior.stats().closed,true);a.equal(b.finish().length,0);G.dispose();b.close();
console.log('Native shadow bridge fixture: forecast before payment, exact paid receipts, authentic feedback, overlapping wait windows, completed maturity and retirement verified.');
