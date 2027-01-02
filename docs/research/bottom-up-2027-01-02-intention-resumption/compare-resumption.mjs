// Same previously learned route executed in both arms. Withhold only the
// new private pending intention at the single natural optional gate.
import a from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';
import {attestPhysicalDelta} from '../bottom-up-2027-01-02-self-social-custody/host/native-custody-relation-port.mjs';
const [out,p1,p2]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),A=read(p1),C=read(p2),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
a.deepEqual(A.site,C.site);a.equal(A.seconds,C.seconds);a.deepEqual(A.custodyApproachDecisions,C.custodyApproachDecisions);
a.equal(A.resumeDecisions.length,1);a.equal(C.resumeDecisions.length,1);
const x=A.resumeDecisions[0],y=C.resumeDecisions[0],t=x.t,actor=x.actor,target=x.result.intent.target;
a.equal(y.t,t);a.equal(y.actor,actor);a.deepEqual(x.scope,y.scope);a.deepEqual(x.args,y.args);a.deepEqual(x.result,y.result);
a.equal(x.selected,x.result.index);a.equal(y.selected,0);a.equal(y.withheld.reason,'no-intention');a.equal(x.need,'understanding');a.equal(y.need,'understanding');
const prefix={};
for(const k of ['frames','selfCustodyFrames','heldHandlingFrames','rows','decisions','goalSnapshots','availabilityEvents','metabolicReceipts','digestiveTransfers','availabilityQueries','menus','menuBodies','contacts','chainReceipts','authenticBodyFeedback','resumeEvents','resumeOffers']){
 const f=d=>(d[k]??[]).filter(r=>(r.endTick??r.t)<t);a.deepEqual(f(A),f(C),'prior '+k);prefix[k]=f(A).length;
}
for(const k of ['training','queries']){const f=d=>d.custodyRelationLive.flatMap(x=>x[k]??[]).filter(z=>(z.record?.end??z.observation?.end)<t);a.deepEqual(f(A),f(C),'prior private '+k);prefix['private-'+k]=f(A).length;}
const care=x.result.intent.paidCare;
a.ok(care.t<t);a.deepEqual(A.resumeEvents.find(e=>e.kind==='care-completion'&&e.e.receipt===care.receipt),C.resumeEvents.find(e=>e.kind==='care-completion'&&e.e.receipt===care.receipt));
function physical(d,c){
 const rs=d.rows.filter(z=>same(z.row.token,c.row.token)),r=rs.find(z=>z.row.kind==='request'),b=rs.find(z=>z.row.kind==='dispatch-return');if(!r||!b)return null;
 const before=d.goalSnapshots.find(z=>z.actor===c.actorId&&z.t===r.t&&z.phase==='decision'&&same(z.action,c.row.request)&&z.at===r.row.start.at),after=d.goalSnapshots.find(z=>z.actor===c.actorId&&z.t===c.t&&z.phase==='completion'&&z.receipt?.eventId===c.row.eventId&&same(z.receipt.token,c.row.token));
 const receipt=attestPhysicalDelta({actor:c.actorId,session:c.row.token.session,epoch:c.row.token.epoch,scene:c.row.end.scene},r,b,c,before,after);
 return receipt?{receipt,completion:c,before:before.inventory,after:after.inventory}:null;
}
function action(d,z){
 const r=d.rows.find(r=>r.actorId===actor&&r.t===t&&r.row.kind==='request');a.ok(r);const xs=d.rows.filter(w=>same(w.row.token,r.row.token)),b=xs.find(w=>w.row.kind==='dispatch-return'),c=xs.find(w=>w.row.kind==='completion');a.ok(b&&c);a.deepEqual(c.row.request,z.actual);
 const paid=c.row.result.durationSeconds??0,p=paid>0?physical(d,c):null;
 return {actual:z.actual,admitted:b.row.admitted,paid,result:c.row.result,contact:p};
}
function later(d){
 const rs=d.rows.filter(c=>c.actorId===actor&&c.t>=t&&c.row.kind==='completion'&&c.row.request?.targetId===target).map(c=>physical(d,c)).filter(Boolean),body=d.chainReceipts.filter(z=>z.record.actor===actor&&z.record.recognizedAt>x.args.at&&(z.record.sourceTarget===target||z.record.outputTarget===target)).map(z=>z.record);
 return {all:rs.map(z=>({t:z.completion.t,at:z.completion.row.end.at,action:z.completion.row.request,paid:z.receipt.paid,delta:z.receipt.delta,result:z.completion.row.result})),firstPaid:rs[0]?.completion.row.end.at??null,firstGain:rs.find(z=>z.receipt.delta===1)?.completion.row.end.at??null,body};
}
const report={seed:A.site.ecologySeed,actor,target,gateTick:t,gateAt:x.args.at,observationEnd:x.result.intent.observationEnd,arrivalAt:x.result.intent.formedAt,retentionSeconds:x.args.at-x.result.intent.formedAt,paidCare:care,identicalPrefix:prefix,active:action(A,x),control:action(C,y),activeLater:later(A),controlLater:later(C)};
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
