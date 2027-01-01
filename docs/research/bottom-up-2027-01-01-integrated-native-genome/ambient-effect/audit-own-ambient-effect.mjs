import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnAmbientEffectMemory} from './own-ambient-effect.mjs';
const axes=['warmth','wind','precipitation'],av=f=>axes.map(k=>f.ambient[k]),ap=c=>['shape','texture','color'].map(k=>c.appearance[k]),key=JSON.stringify,eq=(x,y)=>a.deepEqual(x,y),dist=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y);
let checks=0;const ok=x=>{a.ok(x);checks++;},e=(x,y)=>{eq(x,y);checks++;},arms=[];
for(const file of process.argv.slice(2,-1)){
 const d=JSON.parse(fs.readFileSync(file)),models=new Map(),accepted=[],forecasts=[],missing=[];
 const choices=d.thermalDecisions.filter(x=>x.matched&&x.choice.kind==='stay');
 for(const p of choices){
  const f=p.frame,sc={actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene},k=key(sc),cue=f.cues.find(x=>x.id===p.choice.cue.id);
  ok(cue&&cue.motion==='still'&&dist(f.position,cue.position)<=40);
  if(!models.has(k))models.set(k,createOwnAmbientEffectMemory(sc,{},(_,r)=>r));
  const model=models.get(k),query={...sc,at:f.at,cueId:cue.id,appearance:ap(cue),ambient:av(f),mode:p.choice.mode,bodyBefore:f.body.thermal,seconds:p.action.seconds};
  const forecast=model.recall(query);
  const r=d.thermalReceipts.find(x=>x.actor===p.actor&&x.decisionTick===p.t);
  if(!r){missing.push({actor:p.actor,t:p.t,reason:'no-paid-completion'});continue;}
  const rows=d.rows.filter(x=>key(x.row.token)===key(r.token)),b=rows.find(x=>x.row.kind==='request'),dis=rows.find(x=>x.row.kind==='dispatch-return'),end=rows.find(x=>x.row.kind==='completion');
  ok(r.exact&&b&&dis&&end&&dis.row.admitted&&!dis.row.threw&&end.row.link==='exact-active-or-synchronous-request');e(b.t,p.t);e(b.row.start.at,f.at);e(b.row.start.position,f.position);e(dis.row.normalizedRequest,p.action);e(end.row,r.receipt);e(r.startingStrain,f.strain);ok(end.row.result.ok===true&&end.row.result.code==='WAITED'&&end.row.result.durationSeconds>0);
  const after=d.recessFrames.find(x=>x.actor===p.actor&&x.session===f.session&&x.epoch===f.epoch&&x.scene===f.scene&&x.at>=end.row.end.at);
  const afterCue=after?.cues?.find(x=>x.id===cue.id);
  if(!after||after.at-end.row.end.at>.35||!afterCue||afterCue.motion!=='still'||dist(after.position,end.row.end.position)>3||key(ap(cue))!==key(ap(afterCue))||key(cue.position)!==key(afterCue.position)){missing.push({actor:p.actor,t:p.t,reason:'missing-fresh-end-sensation'});continue;}
  const evidence={...sc,cueId:cue.id,appearance:ap(cue),ambient:av(f),afterAmbient:av(after),mode:p.choice.mode,bodyBefore:f.body.thermal,bodyAfter:r.body.thermal,event:end.row.eventId,startedAt:b.row.start.at,endedAt:end.row.end.at,observedAt:after.at,paid:end.row.result.durationSeconds,action:'wait',code:end.row.result.code,startingStrain:r.startingStrain,endingStrain:r.endingStrain,position:f.position,afterPosition:after.position,cuePoint:cue.position};
  // Earlier observed sensory samples only; actual paid result enters memory
  // strictly after the forecast of that interval has been made.
  if(forecast.reason==='forecast'){ok(forecast.events.every(x=>x<evidence.event));const actual=evidence.startingStrain-evidence.endingStrain;forecasts.push({actor:p.actor,at:f.at,event:evidence.event,forecast,actual,error:Math.abs(forecast.expectedEasing-actual),neutralError:Math.abs(actual)});}
  const z=model.receive(evidence);if(z)accepted.push(z);else missing.push({actor:p.actor,t:p.t,reason:'memory-conservative-abstention'});
 }
 arms.push({arm:d.thermalArm,seed:d.site.ecologySeed,choices:choices.length,accepted,forecasts,missing,meanAbsoluteError:forecasts.length?forecasts.reduce((n,x)=>n+x.error,0)/forecasts.length:null,neutralMeanAbsoluteError:forecasts.length?forecasts.reduce((n,x)=>n+x.neutralError,0)/forecasts.length:null});
}
const result={checks,arms,scope:'Actual own paid stationary receipts and fresh own local sensory observation. Offline prospective replay, not new action authority. Same feature unless two distinct supporting features have actually been experienced.'};
fs.writeFileSync(process.argv.at(-1),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,arms:arms.map(x=>({...x,accepted:x.accepted.length,forecasts:x.forecasts.length,missing:x.missing}))},null,2));
