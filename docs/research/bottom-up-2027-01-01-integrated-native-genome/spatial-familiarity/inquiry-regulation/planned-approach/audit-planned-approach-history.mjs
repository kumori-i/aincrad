// Replay the exact previously independently verified native paid path
// witnesses. Query projection contains only the admitted path before
// movement; actual completion receipt arrives separately. No new native
// behavior, no attribution that this memory caused route selection.
import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnPlannedApproachMemory} from './own-planned-approach-memory.mjs';
const d=JSON.parse(fs.readFileSync(process.argv[3]));let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},key=JSON.stringify,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),nodeId=p=>{ok(point(p));return key([p.x,p.y]);},models=new Map(),reports=[];
eq(d.authority,false);eq(d.records.length,d.recorded);ok(d.stable<=d.recorded);let unavailable=0,zeroPaid=0;
const ordered=[...d.records].sort((x,y)=>x.startedAt-y.startedAt||x.actor.localeCompare(y.actor));
for(const r of ordered){
 const s={actor:r.actor,session:'verified-native-paid-route-'+d.seed,epoch:r.epoch,scene:r.scene},k=key(s);let slot=models.get(k);
 if(!slot){let attempt=null,plan=null;const mem=createOwnPlannedApproachMemory(s,(_,r)=>r===attempt?r:null,(_,q)=>q===plan?q:null);slot={mem,query(q){plan=q;try{return mem.query(q);}finally{plan=null;}},receive(r){attempt=r;try{return mem.receive(r);}finally{attempt=null;}}};models.set(k,slot);}
 const w=r.routeWitness;if(w.status!=='stable-admitted-plan'){unavailable++;continue;}if(!(r.paidSeconds>0)){zeroPaid++;continue;}ok(Array.isArray(w.waypoints)&&w.waypoints.length>0);
 const goal=key([r.action.type,r.action.target]),start=nodeId(r.start),path=w.waypoints.map(nodeId),q={...s,goal,start,path,at:r.startedAt,authority:false};
 const forecast=slot.query(q);eq(forecast.authority,false);eq(forecast.uncertain,true);
 const result=r.code==='ARRIVED'&&r.ok?'arrived':r.code==='ROUTE_BLOCKED'&&!r.ok&&w.blockedSegment?'blocked':'other',blockedIndex=result==='blocked'?w.index:null,blockedSegment=result==='blocked'?{from:nodeId(w.blockedSegment.from),to:nodeId(w.blockedSegment.to),initial:w.index===0}:null;
 const record={...s,goal,start,end:nodeId(r.end),path,event:r.eventId,startedAt:r.startedAt,endedAt:r.endedAt,paid:r.paidSeconds,result,blockedIndex,blockedSegment};
 const learned=slot.receive(record);eq(learned.reason,'recorded-own-paid-approach');eq(learned.record,record);
 reports.push({actor:s.actor,goal,startedAt:r.startedAt,event:r.eventId,forecast,actual:result,paidSeconds:r.paidSeconds,blockedSegment});
}
const afterFailure=reports.filter(x=>(x.forecast.priorFailedEvents??[]).length),counts={};for(const r of afterFailure)counts[r.forecast.reason]=(counts[r.forecast.reason]??0)+1;
const result={checks,seed:d.seed,authority:false,scope:'actual admitted path projection preceding exact paid completion; retrospective, no decision influence',inputRecords:d.recorded,unavailable,zeroPaid,complete:reports.length,afterFailure:afterFailure.length,counts,afterFailureActual:afterFailure.map(r=>({actor:r.actor,goal:r.goal,priorFailed:r.forecast.priorFailedEvents,priorArrived:r.forecast.priorArrivals,reason:r.forecast.reason,exactBlockedEdges:r.forecast.exactPreviousBlockage,ambiguousInitial:r.forecast.ambiguousInitialBlockage,actual:r.actual,paid:r.paidSeconds})),reports};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,reports:undefined}));
