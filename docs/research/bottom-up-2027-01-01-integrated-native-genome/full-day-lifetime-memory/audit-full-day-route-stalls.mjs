// Observe exact own paid route endpoints and actual embodied progress.
// No hidden route geometry or source identity is used to infer stagnation.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const key=JSON.stringify,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),hash=x=>createHash('sha256').update(key(x)).digest('hex');let checks=0;const out=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),groups=new Map(),actors=[];
 for(const r of d.rows){const k=key(r.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
 for(const n of d.final){const a0=n.id,late=d.decisions.filter(x=>x.actor===a0&&x.t>86400),food=late.filter(x=>x.need==='food'&&x.action.type==='move'),all=late.filter(x=>x.need==='food'),paid=[],unknown=[];
  for(const x of food){const req=d.rows.find(r=>r.actorId===a0&&r.t===x.t&&r.row.kind==='request'),rs=req?groups.get(key(req.row.token)):[],dis=rs?.find(r=>r.row.kind==='dispatch-return'),end=rs?.find(r=>r.row.kind==='completion');if(!req||!dis||!end||rs.length!==3||!dis.row.admitted||dis.row.threw||!key(dis.row.normalizedRequest).includes('move')||key(end.row.request)!==key(x.action)||req.row.start.at!==x.at||req.row.start.scene!==end.row.end.scene||!(end.row.result.durationSeconds>0)){unknown.push({t:x.t,at:x.at,target:x.action.target,result:end?.row.result.code??'horizon-censored'});continue;}
   const before=req.row.start.position,after=end.row.end.position,target=x.action.target,progress=dist(before,target)-dist(after,target),net=dist(before,after),state=d.bodySamples.findLast(b=>b.actor===a0&&b.epoch===x.epoch&&b.t<=x.t);
   a.ok(Number.isFinite(progress)&&Number.isFinite(net));checks++;paid.push({t:x.t,at:x.at,completed:end.row.end.at,completedTick:end.t,event:end.row.eventId,target,before,after,progress,net,physicalDistance:end.row.result.distance??null,code:end.row.result.code,paid:end.row.result.durationSeconds,nearbyBodySample:state?{t:state.t,energy:state.body.energy,hunger:state.body.hunger,thermal:state.body.thermal,overall:state.body.overall}:null});}
  const counts=Object.fromEntries(Object.entries(Object.groupBy(paid,x=>x.code)).map(([k,v])=>[k,v.length]));
  const stalled=paid.filter(x=>x.code==='ACTION_TIMEOUT'&&x.paid>=8&&x.progress<=20),pairs=[];
  for(let i=0;i<stalled.length;i++){const x=stalled[i],p=stalled.slice(0,i).findLast(y=>x.at-y.completed<=60&&x.at>y.completed&&key(x.target)===key(y.target)&&dist(x.before,y.before)<=40&&dist(x.after,y.after)<=40);if(!p)continue;if(paid.some(y=>y.t>p.t&&y.t<x.t&&y.code==='ARRIVED'))continue;pairs.push({first:p,second:x});}
  const cold=d.bodySamples.filter(x=>x.actor===a0&&x.body.thermal==='dangerously cold'),first=cold[0],thermalDecisions=first?d.decisions.filter(x=>x.actor===a0&&x.t>=first.t&&x.need==='thermal').length:0;
  const summary={actor:a0,lateFoodDecisions:all.length,lateFoodMoves:food.length,lateFoodSampleDecisions:all.filter(x=>x.action.type==='sample').length,paidMoves:paid.length,unknownMoves:unknown.length,outcomes:counts,stalled:stalled.length,repeatedSameWaypoint:pairs.length,distinctWaypoints:new Set(paid.map(x=>key(x.target))).size,firstRepeated:pairs[0]??null,lateColdSamples:cold.length,firstDangerouslyColdAt:first?first.t/60:null,thermalDecisionsAfterCold:thermalDecisions,paidHash:hash(paid)};
  actors.push(summary);
 }
 out.push({seed:d.site.ecologySeed,seconds:d.seconds,actors});console.log(JSON.stringify({seed:d.site.ecologySeed,actors:actors.map(({firstRepeated,...r})=>({...r,firstRepeated:firstRepeated?{first:firstRepeated.first.at,second:firstRepeated.second.at,target:firstRepeated.first.target,progress:[firstRepeated.first.progress,firstRepeated.second.progress]}:null}))}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
