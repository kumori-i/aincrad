import a from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createNativeMotorFeasibility,attestNativeMotor} from './native-motor-feasibility-port.mjs';
import {createOwnMotorFeasibility} from './own-motor-feasibility.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const src=process.argv[2],raw=JSON.parse(readFileSync(src)),records=[],skipped=[],forecasts=[],offers=[],proof=[];
const byToken=new Map();for(const {t,actorId,row} of raw.rows){if(!row.token)continue;const k=JSON.stringify(row.token);if(!byToken.has(k))byToken.set(k,{});const p=byToken.get(k);if(row.kind==='request')p.begin=row;else if(row.kind==='dispatch-return')p.dispatch=row;else if(row.kind==='completion')p.completion=row;else if(row.kind==='censored')p.censored=row;}
const payments=new Map(raw.accessPayments.map(x=>[x.actor+'|'+x.payment.epoch+'|'+x.payment.event,x.payment]));
const scopes=new Map(),scope=(actor,token,scene)=>({actor,session:token.session,epoch:token.epoch,scene}),get=s=>{const k=JSON.stringify(s);if(!scopes.has(k))scopes.set(k,createNativeMotorFeasibility(s));return scopes.get(k);};
const eventRows=[];
for(const rr of raw.motorReceipts){const {motor:m,token}=rr;ok(token);eq(rr.actor,m.actor);const p=byToken.get(JSON.stringify(token));ok(p?.begin&&p.dispatch&&p.completion&&!p.censored);const pay=payments.get(m.actor+'|'+m.epoch+'|'+m.event);ok(pay);const s=scope(m.actor,token,m.scene);const rec=attestNativeMotor(s,p.begin,p.dispatch,p.completion,m,pay);if(!rec){skipped.push({actor:m.actor,event:m.event,recovery:m.recovery,code:m.result});if(!m.recovery)console.error('NONRECOVERY UNATTESTED',m.actor,m.event,m.result,m.routeIndex,JSON.stringify(m.path),p.dispatch.normalizedRequest);continue;}
 eq(rec.event,p.completion.eventId);eq(rec.segments.length,m.segments.length);eq(p.completion.route.index,m.routeIndex);eq(p.completion.route.length,m.path.length);ok(Math.abs(rec.segments.reduce((v,x)=>v+x.paid,0)-pay.paidSeconds)<1e-6);
 for(const x of rec.segments){eq(x.context.target,m.path[x.index]);eq(x.context.motor,m.action.type);if(x.outcome==='reached')ok(Math.hypot(x.end.x-x.context.target.x,x.end.y-x.context.target.y)<3+1e-7);if(x.outcome==='blocked'){eq(m.routeIndex,x.index);eq(m.result,'ROUTE_BLOCKED');}eventRows.push({at:x.context.at,kind:'query',actor:m.actor,s,x,rec});}
 eventRows.push({at:rec.endedAt,kind:'record',actor:m.actor,s,p,rec,m,pay});proof.push({t:rr.t,scope:s,motor:m,payment:pay,begin:p.begin,dispatch:p.dispatch,completion:p.completion});
}
for(const g of raw.accessOffers){const s={actor:g.actor,session:g.query.session,epoch:g.query.epoch,scene:g.query.scene};eventRows.push({at:g.query.at,kind:'offer',actor:g.actor,s,g});}
const order={offer:0,query:1,record:2};eventRows.sort((a,b)=>a.at-b.at||order[a.kind]-order[b.kind]);
const pending=new Map();
for(const e of eventRows){const p=get(e.s);if(e.kind==='query'){
 const pred=p.read(e.x.context);const k=e.actor+'|'+e.rec.event+'|'+e.x.index;pending.set(k,{actor:e.actor,scope:e.s,at:e.at,event:e.rec.event,index:e.x.index,context:e.x.context,pred});
}else if(e.kind==='offer'){
 const {g}=e;const qs=g.query.options.map(x=>x.initialMotor?p.read(x.initialMotor):null);offers.push({actor:g.actor,at:g.query.at,t:g.t,goal:g.query.goal,eligible:g.result.reason==='eligible-reassessment',oldIndex:g.result.index??null,base:g.query.options[0],oldAlternative:g.result.index?g.query.options[g.result.index]:null,predictions:qs,options:g.query.options,priorAccess:g.result});
}else{
 const z=p.record(e.p.begin,e.p.dispatch,e.p.completion,e.m,e.pay);eq(z.reason,'received');const own=p.inspect().filter(x=>x.event===e.rec.event);eq(own.length,z.retained);
 for(const x of e.rec.segments){const k=e.actor+'|'+e.rec.event+'|'+x.index,pre=pending.get(k);ok(pre);const data=own.find(o=>o.index===x.index);forecasts.push({...pre,label:data?.label??null,outcome:x.outcome,paid:x.paid,propulsion:x.propulsion,end:x.end});pending.delete(k);}records.push({actor:e.actor,event:e.rec.event,retained:z.retained,unresolved:z.unresolved,terminal:e.rec.terminal,segments:e.rec.segments.length});
}}
eq(pending.size,0);
const measured=forecasts.filter(x=>x.label!==null),predicted=measured.filter(x=>x.pred.estimate!==null&&Number.isFinite(x.pred.estimate)),metric=xs=>({n:xs.length,positive:xs.filter(x=>x.label===1).length,correct:xs.filter(x=>(x.pred.estimate>=.5)===(x.label===1)).length,brier:xs.length?xs.reduce((v,x)=>v+(x.pred.estimate-x.label)**2,0)/xs.length:null,motorBrier:xs.length?xs.reduce((v,x)=>v+(x.pred.motor.probability-x.label)**2,0)/xs.length:null,perceptBrier:xs.length?xs.reduce((v,x)=>v+(x.pred.percept.probability-x.label)**2,0)/xs.length:null});
const eligibility=offers.filter(x=>x.eligible).map(x=>({actor:x.actor,at:x.at,oldIndex:x.oldIndex,base:x.predictions[0]?.reason,alt:x.predictions[x.oldIndex]?.reason,indexReasons:x.predictions.map(y=>y?.reason),baseStart:x.base.initialMotor?.start,baseTarget:x.base.initialMotor?.target,altStart:x.oldAlternative?.initialMotor?.start,altTarget:x.oldAlternative?.initialMotor?.target}));
const summary={site:raw.site.ecologySeed,seconds:raw.seconds,arm:raw.accessArm,checks,motorReceipts:raw.motorReceipts.length,attested:records.length,skipped,paidSegments:forecasts.length,labels:measured.length,positive:measured.filter(x=>x.label===1).length,initial:metric(predicted.filter(x=>x.index===0)),all:metric(predicted),local:metric(predicted.filter(x=>x.pred.reason.startsWith('local-'))),context:metric(predicted.filter(x=>x.pred.reason.startsWith('context-'))),abstentions:measured.length-predicted.length,offers:offers.length,eligibility};
writeFileSync(process.argv[3],JSON.stringify({summary,records,forecasts,offers,proof},null,2)+'\n');console.log(JSON.stringify(summary,null,2));
