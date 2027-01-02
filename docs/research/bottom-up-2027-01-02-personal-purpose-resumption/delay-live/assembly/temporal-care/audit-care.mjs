import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {appraiseTemporalCare} from './host/temporal-care-alternative.mjs';
import {appraiseTemporalCare as finalGuardedAppraisal} from '../../../../../../dna/experimental/temporal-care-alternative.mjs';
import {createOwnDelayedEffectMemory} from '../../host/own-delayed-effect.mjs';
const [out,file]=process.argv.slice(2),d=JSON.parse(zlib.gunzipSync(fs.readFileSync(file))),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let checks=0;const models=new Map(),counts={};function eq(x,y,msg){a.deepEqual(x,y,msg);checks++}function ok(x,msg){a.ok(x,msg);checks++}
for(const e of d.temporalCareOffers){
 const q=e.args,s=e.scope,k=JSON.stringify(s),snap=d.goalSnapshots.find(y=>y.actor===e.actor&&y.epoch===s.epoch&&y.scene===s.scene&&y.t===e.t&&y.phase==='decision');ok(snap&&snap.inventory.includes(q.target));eq(snap.body,q.body);eq(snap.at,q.at);
 eq(q.context,[q.body[q.need],q.body.hunger,q.body.overall]);eq(q.body.energy,'waning');eq(q.body.hunger,'content');eq(q.body.thirst,'quenched');eq(q.body.overall,'settled');
 const [token,event]=JSON.parse(q.pending.receipt),receipt=d.metabolicReceipts.find(x=>x.actor===e.actor&&same(x.receipt.token,token)&&x.receipt.eventId===event);ok(receipt&&receipt.t<e.t&&receipt.request.targetId===q.target&&receipt.receipt.result.ok&&receipt.receipt.result.durationSeconds>0);eq(receipt.receipt.result.ingestionId,q.pending.ingestionId);eq(receipt.receipt.end.at,q.pending.sampledAt);eq(receipt.receipt.result.durationSeconds,q.pending.paid);
 const req=d.rows.find(y=>y.row.kind==='request'&&same(y.row.token,token)),sample=d.delayQueries.find(y=>y.actor===s.actor&&y.scope.session===s.session&&y.scope.epoch===s.epoch&&y.t===req?.t&&y.target===q.target);ok(req&&sample);
 let p=models.get(k);if(!p){p={i:0,m:createOwnDelayedEffectMemory(s,(_,x)=>x),past:d.delayTraining.filter(x=>same(s,x.scope))};models.set(k,p);}
 while(p.i<p.past.length&&p.past[p.i].t<e.t){ok(p.m.receive(p.past[p.i].e));p.i++;}
 const timing=p.m.query({...s,at:q.at,target:q.target,cue:sample.cue,detail:sample.detail,motor:q.pending.motor,need:q.need,ingestionId:q.pending.ingestionId,sampledAt:q.pending.sampledAt});eq(timing,q.timing);
 const expected=[];
 for(const group of timing.forecast?.instances??[])for(const ex of group.examples){
  const z=d.chainReceipts.find(y=>y.t<e.t&&y.record.actor===s.actor&&y.record.session===s.session&&y.record.epoch===s.epoch&&y.record.recognitionEvent===ex.event&&y.record.ingestionId===ex.ingestion&&y.record[q.need]==='easing'&&y.record.recognizedAt<q.at&&y.record.pain==='none'&&y.record.effect!=='discomfort');if(!z)continue;
  const r=z.record,pay=d.metabolicReceipts.find(y=>y.actor===s.actor&&y.receipt.token.session===s.session&&y.receipt.token.epoch===s.epoch&&y.receipt.result.ingestionId===r.ingestionId&&y.receipt.result.ok&&y.receipt.result.durationSeconds>0),request=pay&&d.rows.find(y=>y.row.kind==='request'&&same(y.row.token,pay.receipt.token)),old=request&&d.delayQueries.find(y=>y.actor===s.actor&&y.t===request.t&&y.target===r.outputTarget);if(!old)continue;
  if(d.metabolicReceipts.some(y=>y.actor===s.actor&&y.receipt.token.session===s.session&&y.receipt.token.epoch===s.epoch&&y.receipt.result.ok&&y.receipt.result.durationSeconds>0&&y.receipt.end.at>r.sampledAt&&y.receipt.end.at<r.recognizedAt&&y.receipt.result.ingestionId!==r.ingestionId))continue;
  expected.push({...s,target:r.outputTarget,ingestionId:r.ingestionId,recognitionEvent:r.recognitionEvent,sampledAt:r.sampledAt,recognizedAt:r.recognizedAt,need:q.need,eased:true,adverse:false,isolated:true,paid:pay.receipt.result.durationSeconds,context:[old.body[q.need],old.body.hunger,old.body.overall]});
 }
 eq(expected,q.isolated);const result=appraiseTemporalCare(s,q);eq(result,e.result);eq(finalGuardedAppraisal(s,q),result,'final stricter input guards exact');counts[result.reason]=(counts[result.reason]??0)+1;
 if(e.prospective){const x=d.temporalCareDecisions.find(y=>y.t===e.t&&y.actor===e.actor);ok(x&&x.need==='food');eq(x.actual,e.selected?q.alternative.action:q.base.action);eq(e.selected,d.temporalCareArm==='active'?1:0);if(d.temporalCareArm==='memory-withheld')eq(e.withheld,appraiseTemporalCare(s,{...q,timing:null,isolated:[]}));}
}
eq(d.proofDiagnostics,[]);
const r={seed:d.site.ecologySeed,rawSha256:d.rawSha256,arm:d.temporalCareArm,checks,offers:d.temporalCareOffers.length,counts,actualDecisions:d.temporalCareDecisions.length};fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r));
