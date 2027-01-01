// Read-only prospective retry appraisal from actual own route receipts.
// No actual route/path or alternative is invented; subsequent actual native
// decisions independently validate repeated stagnation, not a causal remedy.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createOwnRouteReconsideration} from './own-route-reconsideration.mjs';
const key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex');let checks=0;const out=[];
for(const f of process.argv.slice(3)){const d=JSON.parse(fs.readFileSync(f)),groups=new Map(),models=new Map(),events=[],queries=[],counts={};
 for(const r of d.rows){const k=key(r.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
 const inc=k=>counts[k]=(counts[k]??0)+1,get=s=>{const k=key([s.actor,s.session,s.epoch,s.scene]);if(!models.has(k))models.set(k,createOwnRouteReconsideration(s,{minimumClosing:20,localRadius:40},(_,x)=>x));return models.get(k);};
 for(const rs of groups.values()){
  const req=rs.find(x=>x.row.kind==='request'),dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');
  if(!req||!dis||!dis.row.admitted||dis.row.threw||dis.row.normalizedRequest?.type!=='move')continue;
  const actor=req.actorId,dec=d.decisions.find(x=>x.actor===actor&&x.epoch===req.row.token.epoch&&x.t===req.t&&x.action.type==='move'&&key(x.action)===key(dis.row.normalizedRequest));
  if(!dec||req.row.start.at!==dec.at)continue;
  const s={actor,session:req.row.token.session,epoch:req.row.token.epoch,scene:req.row.start.scene},q={...s,need:dec.need,motor:'move',at:dec.at,target:dec.action.target,position:req.row.start.position};
  queries.push({t:req.t,scope:s,q,actual:dec.action,event:end?.row.eventId??null});
  if(!end||rs.length!==3||key(end.row.request)!==key(dec.action)||end.row.end.scene!==s.scene||!(end.row.result.durationSeconds>0)||end.row.result.ok!==true&&!['ACTION_TIMEOUT','ROUTE_BLOCKED'].includes(end.row.result.code))continue;
  const r={...s,need:dec.need,motor:'move',event:end.row.eventId,startedAt:req.row.start.at,endedAt:end.row.end.at,paid:end.row.result.durationSeconds,target:dec.action.target,before:req.row.start.position,after:end.row.end.position,success:end.row.result.ok===true,timedOut:end.row.result.code==='ACTION_TIMEOUT'};
  events.push({t:end.t,scope:s,r});
 }
 events.sort((a,b)=>a.t-b.t||a.r.event-b.r.event);queries.sort((a,b)=>a.t-b.t);let i=0,signals=[];
 for(const x of queries){while(i<events.length&&events[i].t<x.t){const e=events[i++],z=get(e.scope).receive(e.r);a.ok(z);checks++;}
  const r=get(x.scope).query(x.q);a.equal(r.authority,false);checks++;inc(r.reason);
  if(r.reason==='reconsider-route-purpose'){
   const truth=events.find(e=>e.r.actor===x.scope.actor&&e.r.event===x.event&&e.r.session===x.scope.session)?.r,late=x.q.at>1440;
   inc(late?'later-signal':'early-signal');if(truth?.timedOut)inc('actual-following-timeout');if(truth?.success)inc('actual-following-arrival');if(x.q.need==='food')inc('food-signal');
   signals.push({actor:x.scope.actor,t:x.t,at:x.q.at,need:x.q.need,target:x.q.target,evidence:r.evidence,actualLaterOutcome:truth?{success:truth.success,timedOut:truth.timedOut,event:truth.event}:null});
  }
 }
 const first=Object.fromEntries([...new Set(signals.map(x=>x.actor))].map(a=>[a,signals.find(x=>x.actor===a)]));
 out.push({seed:d.site.ecologySeed,seconds:d.seconds,counts,signalCount:signals.length,first,signalsHash:hash(signals),signals});console.log(JSON.stringify({seed:d.site.ecologySeed,counts,first}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
