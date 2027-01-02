import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
const [out,ap,cp]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),A=read(ap),C=read(cp),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
a.equal(A.temporalCareArm,'active');a.equal(C.temporalCareArm,'memory-withheld');a.deepEqual(A.site,C.site);a.equal(A.seconds,C.seconds);
if(!A.temporalCareDecisions.length&&!C.temporalCareDecisions.length){fs.writeFileSync(out,JSON.stringify({seed:A.site.ecologySeed,reason:'no-native-eligible-care-gate',activeOffers:A.temporalCareOffers.length,controlOffers:C.temporalCareOffers.length},null,2)+'\n');process.exit(0);}
a.equal(A.temporalCareDecisions.length,1);a.equal(C.temporalCareDecisions.length,1);
const x=A.temporalCareDecisions[0],y=C.temporalCareDecisions[0];a.equal(x.actor,y.actor);a.equal(x.t,y.t);a.deepEqual(x.args,y.args);a.deepEqual(x.result,y.result);a.equal(x.result.reason,'eligible-temporal-care-alternative');a.equal(x.selected,1);a.equal(y.selected,0);a.equal(y.withheld.reason,'no-supported-pending-window');a.deepEqual(x.actual,x.args.alternative.action);a.deepEqual(y.actual,y.args.base.action);
const t=x.t,actor=x.actor,prefix={};
for(const k of ['decisions','menus','menuBodies','rows','contacts','moves','chainReceipts','authenticBodyFeedback','metabolicReceipts','digestiveTransfers','goalSnapshots','personalEvents','personalOffers','resumeEvents','resumeOffers','custodyApproachOffers','custodyApproachDecisions','delayQueries','delayTraining','delaySkipped','temporalCareOffers']){
 const f=z=>z[k].filter(v=>(v.endTick??v.t)<t);a.deepEqual(f(A),f(C),'exact before choice '+k);prefix[k]=f(A).length;
}
function paid(d,g){
 const req=d.rows.find(r=>r.actorId===actor&&r.t===t&&r.row.kind==='request');a.ok(req);
 const rs=d.rows.filter(r=>same(r.row.token,req.row.token)),dispatch=rs.find(r=>r.row.kind==='dispatch-return'),c=rs.find(r=>r.row.kind==='completion');a.ok(dispatch&&c&&dispatch.row.admitted&&!dispatch.row.threw&&same(dispatch.row.normalizedRequest,g.actual)&&same(c.row.request,g.actual)&&c.row.link==='exact-active-or-synchronous-request'&&c.row.result.ok&&c.row.result.durationSeconds>0&&c.row.result.durationSeconds<=c.row.end.at-req.row.start.at+1e-8);
 const feedback=d.chainReceipts.filter(z=>z.record.actor===actor&&z.record.session===g.scope.session&&z.record.epoch===g.scope.epoch&&z.record.ingestionId===g.args.pending.ingestionId&&z.t>t).map(z=>z.record);
 const later=d.decisions.filter(z=>z.actor===actor&&z.t>t),firstSample=later.find(z=>z.action.type==='sample'),firstSame=later.find(z=>z.action.type==='sample'&&z.action.targetId===g.args.target),samples=d.metabolicReceipts.filter(z=>z.actor===actor&&z.t>t&&z.request.type==='sample'&&z.receipt.result.ok&&z.receipt.result.durationSeconds>0);
 const last=d.goalSnapshots.filter(z=>z.actor===actor).at(-1),end=d.final.find(z=>z.id===actor);
 const phys=end?.physiology;
 return {action:g.actual,paid:c.row.result.durationSeconds,result:c.row.result,completedAt:c.row.end.at,firstSample:firstSample??null,firstSameSample:firstSame??null,paidLaterSamples:samples.length,pendingOwnFeedback:feedback,first12Decisions:later.slice(0,12),lastBody:last?.body??null,finalPhysiology:phys?{energy:phys.energy,water:phys.water,totals:phys.totals,hunger:phys.hunger,stamina:phys.stamina,temperature:phys.temperature}:null};
}
const active=paid(A,x),control=paid(C,y),r={seed:A.site.ecologySeed,t,at:x.args.at,actor,prefix,priorTiming:{remaining:x.result.remainingObservedDelay,support:x.result.support},active,control,firstRepeatDelay:active.firstSameSample&&control.firstSameSample?active.firstSameSample.at-control.firstSameSample.at:null,limit:'A conservative single calibration choice. No automatic survival benefit, dosage sufficiency or generalized waiting policy claim.'};fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r,null,2));
