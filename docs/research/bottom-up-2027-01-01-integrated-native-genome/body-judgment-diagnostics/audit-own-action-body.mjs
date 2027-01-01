import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnActionBodyMemory} from './own-action-body-memory.mjs';import {createOwnBodyForecast} from './own-body-forecast.mjs';
const key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),same=(x,y)=>key(x)===key(y);
let checks=0;const out=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),dims=Object.keys(d.bodySamples[0].body).filter(x=>x!=='activity'),by=Object.groupBy(d.bodySamples,x=>x.actor),groups=new Map(),records=[],rejects={},note=k=>rejects[k]=(rejects[k]??0)+1;
 for(const rr of d.rows){const k=key(rr.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(rr);}
 for(const rs of groups.values()){
  const req=rs.find(x=>x.row.kind==='request'),dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');
  // Study only actual long rest/sleep requests. The portable predictor has
  // no motor-specific mapping or predefined direction of change.
  if(!end||!['rest','sleep'].includes(end.row.request?.type))continue;
  if(!req||!dis||rs.length!==3||!dis.row.admitted||dis.row.threw||!same(dis.row.normalizedRequest,end.row.request)||end.row.result?.ok!==true||
   !(end.row.result.durationSeconds>0)||req.row.start.scene!==end.row.end.scene||!(req.t<=dis.t&&dis.t<end.t)||end.row.end.at-req.row.start.at+1e-8<end.row.result.durationSeconds){note('no-paid-complete-action');continue;}
  const actor=req.actorId,token=req.row.token,first=by[actor].find(x=>x.t>req.t&&x.t<end.t&&x.epoch===token.epoch),endpoint=first?by[actor].find(x=>x.t===first.t+1800&&x.t<end.t&&x.epoch===token.epoch):null;
  if(!first||!endpoint){note('no-complete-within-action-horizon');continue;}
  const windows=by[actor].filter(x=>x.t>=first.t&&x.t<=endpoint.t&&x.epoch===token.epoch);if(windows.length!==4||windows.some((x,i)=>x.t!==first.t+i*600||x.lifecycle!=='AWAKE'||!same(x.position,first.position)||!(end.row.request.type==='rest'?x.body.activity==='resting':['sleeping','dozing'].includes(x.body.activity)))){note('sensation-gap-or-inconsistent-activity');continue;}
  if(d.decisions.some(x=>x.actor===actor&&x.epoch===token.epoch&&x.t>req.t&&x.t<end.t)||d.rows.some(x=>x.actorId===actor&&x.row.kind==='request'&&x.t>req.t&&x.t<end.t)){note('intervening-own-action');continue;}
  const body=x=>Object.fromEntries(dims.map(k=>[k,x.body[k]])),r={actor,session:token.session,epoch:token.epoch,scene:req.row.start.scene,motor:end.row.request.type,episode:key(token),event:end.row.eventId,startedAt:req.row.start.at,at:first.t/60,endedAt:endpoint.t/60,recognizedAt:end.row.end.at,paid:end.row.result.durationSeconds,before:body(first),after:body(endpoint)};
  a.ok(r.startedAt<r.at&&r.endedAt<r.recognizedAt);checks++;records.push(r);
 }
 const scores={},lateScores={},reports=[];
 for(const actor of Object.keys(by)){
  const epochs=[...new Set(by[actor].map(x=>x.epoch))];for(const epoch of epochs){
   const actorRows=records.filter(r=>r.actor===actor&&r.epoch===epoch);
   const base=createOwnBodyForecast(actor,'own-native-body',epoch,dims,(_,x)=>x),baseAt=new Map();let sequence=0;
   for(const r of by[actor].filter(x=>x.epoch===epoch)){const z=base.observe({actor,session:'own-native-body',epoch,sequence:++sequence,at:r.t/60,lifecycle:r.lifecycle,body:r.body});a.ok(z);checks++;if(z.forecast)baseAt.set(r.t/60,z.forecast.estimates);}
   for(const scene of [...new Set(actorRows.map(r=>r.scene))]){
    const rs=actorRows.filter(r=>r.scene===scene).sort((a,b)=>a.at-b.at),scope={actor,session:rs[0].session,epoch,scene},model=createOwnActionBodyMemory(scope,dims,(_,x)=>x),admit=[...rs].sort((a,b)=>a.recognizedAt-b.recognizedAt),seen=new Set();let i=0;
    for(const r of rs){
     while(i<admit.length&&admit[i].recognizedAt<r.at){const p=model.receive(admit[i]);a.ok(p);checks++;seen.add(admit[i++].event);}
     const q={...scope,motor:r.motor,episode:r.episode,at:r.at,body:r.before},p=model.predict(q),b=baseAt.get(r.at);a.ok(p&&b);a.ok(!p.priorEvents.includes(r.event)&&p.priorEvents.every(x=>seen.has(x)));checks+=2;
     const selected={};for(const dim of dims){const z=p.estimates[dim],actual=r.after[dim],change=Number(actual!==r.before[dim]),old=1-b[dim].learned[0],pc=1-z.context[0],pm=1-z.motor[0];a.ok(Math.abs(z.context.reduce((a,b)=>a+b,0)-1)<1e-8);checks++;
      const k=r.motor+'/'+dim;for(const table of r.at>=1440?[scores,lateScores]:[scores]){const s=table[k]??={n:0,changes:0,matched:0,baseline:0,motorForecast:0,contextForecast:0,supportedBaseline:0,supportedContext:0};s.n++;s.changes+=change;s.baseline+=(old-change)**2;s.motorForecast+=(pm-change)**2;s.contextForecast+=(pc-change)**2;if(z.matchedCount>=2){s.matched++;s.supportedBaseline+=(old-change)**2;s.supportedContext+=(pc-change)**2;}}selected[dim]={from:r.before[dim],actual,priorMotor:z.motorCount,matched:z.matchedCount,baseline:old,contextChange:pc};
     }
     reports.push({actor,epoch,scene,motor:r.motor,at:r.at,recognizedAt:r.recognizedAt,event:r.event,prior:p.priorEvents,dimensions:selected});
    }model.close();
   }base.close();
  }
 }
 out.push({seed:d.site.ecologySeed,seconds:d.seconds,qualified:records.length,rejects,scores,lateScores,reportsHash:hash(reports),recordsHash:hash(records),reports});
 console.log(JSON.stringify({seed:d.site.ecologySeed,qualified:records.length,rejects,energy:Object.fromEntries(Object.entries(scores).filter(([k])=>k.endsWith('/energy'))),stamina:Object.fromEntries(Object.entries(scores).filter(([k])=>k.endsWith('/stamina')))}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
