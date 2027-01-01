// Actual native payment evidence is prerequisite. Characterize same-target
// failed movement clusters without changing behavior or treating care
// movement as optional curiosity.
import fs from 'node:fs';import a from 'node:assert/strict';import {INQUIRY_ROUTE_RULES as R} from './own-inquiry-route-regulation.mjs';
const [raw,proof]=process.argv.slice(3,5).map(p=>JSON.parse(fs.readFileSync(p)));
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},key=JSON.stringify,dist=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y);
eq(raw.site.ecologySeed,proof.seed);eq(raw.plannedSeconds,600);eq(raw.proofDiagnostics.length,0);eq(proof.summary.completed,proof.paymentRows.length);
const groups=new Map(),details=[];
for(const row of proof.paymentRows){
 if(row.ok||row.paidSeconds<=0)continue;
 const dec=raw.decisions.find(x=>x.actor===row.actor&&x.epoch===row.epoch&&x.at===row.startedAt);ok(dec);eq(dec.action.type,row.action.type);eq(dec.action.target,row.action.target);
 const k=key([row.actor,row.epoch,row.scene,row.action.type,row.action.target]),prior=groups.get(k)??[];
 const selected=raw.noveltyDecisions.find(x=>x.actor===row.actor&&x.v.at===row.startedAt&&x.activate&&key(x.actual)===key(row.action));
 eq(!!selected,row.selectedSpatial);
 const remainingBefore=dist(row.start,row.action.target),remainingAfter=dist(row.end,row.action.target);
 const last=prior.at(-1),reposition=last?proof.paymentRows.find(x=>x.actor===row.actor&&x.epoch===row.epoch&&x.scene===row.scene&&x.startedAt>=last.endedAt&&x.endedAt<row.startedAt&&x.paidSeconds>0&&x.ok&&x.code==='ARRIVED'&&key(x.end)===key(row.start)):null;
 const detail={actor:row.actor,epoch:row.epoch,scene:row.scene,need:dec.need,eventId:row.eventId,startedAt:row.startedAt,endedAt:row.endedAt,action:row.action,start:row.start,end:row.end,paidSeconds:row.paidSeconds,propelledDistance:row.propelledDistance,remainingBefore,remainingAfter,ratio:remainingBefore>R.near?Math.min(1,remainingAfter/remainingBefore):null,priorExactTargetFailures:prior.length,sameOrNearPriorStart:prior.some(x=>dist(x.start,row.start)<R.changedStart),newPaidReposition:reposition?.eventId??null,actualOptionalSpatialSelection:!!selected};
 prior.push(detail);groups.set(k,prior);details.push(detail);
}
const repeated=[...groups.values()].filter(x=>x.length>1).map(x=>({actor:x[0].actor,target:x[0].action.target,type:x[0].action.type,needs:[...new Set(x.map(r=>r.need))],failedAttempts:x.length,paidSeconds:x.reduce((v,q)=>v+q.paidSeconds,0),sameOrNearPriorStart:x.filter(r=>r.sameOrNearPriorStart).length}));
const result={checks,seed:proof.seed,authority:false,meaning:'actual own paid failed movement, no decision authority or inference of subjective frustration',failed:details.length,selectedSpatialFailures:details.filter(x=>x.actualOptionalSpatialSelection).length,repeated,details};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,details:undefined}));
