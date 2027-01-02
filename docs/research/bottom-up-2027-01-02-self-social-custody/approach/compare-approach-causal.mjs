// Actual native paired route selection, and independent paid arrival/
// subsequent own contact proof. No causal claim without actual receipt.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {attestPhysicalDelta} from '../host/native-custody-relation-port.mjs';
const [out,activePath,controlPath]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),A=read(activePath),C=read(controlPath),key=x=>JSON.stringify(x),same=(a,b)=>key(a)===key(b),dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
a.deepEqual(A.site,C.site);const ar=A.custodyApproachDecisions??[],cr=C.custodyApproachDecisions??[];
if(!ar.length&&!cr.length){const r={seed:A.site.ecologySeed,reason:'no-native-prospective-route-gate',activeOffers:A.custodyApproachOffers?.length??0,withheldOffers:C.custodyApproachOffers?.length??0};fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log(r);process.exit(0);}
a.equal(ar.length,1);a.equal(cr.length,1);const x=ar[0],y=cr[0],t=x.t,actor=x.actor;a.equal(y.t,t);a.equal(y.actor,actor);a.deepEqual(x.scope,y.scope);a.deepEqual(x.args,y.args);a.deepEqual(x.result,y.result);a.equal(x.result.reason,'eligible-observed-custody-approach');a.ok(x.exact&&y.exact);a.equal(x.actualNeed,'understanding');a.equal(y.actualNeed,'understanding');a.equal(x.selected,x.result.index);a.equal(y.selected,0);a.equal(y.withheld.reason,'no-novel-supported-observed-route');
const prefix={};for(const k of ['frames','heldHandlingFrames','selfCustodyFrames','rows','decisions','goalSnapshots','availabilityEvents','metabolicReceipts','digestiveTransfers','availabilityQueries','menus','menuBodies','contacts']){
 const z=v=>(v[k]??[]).filter(r=>(r.endTick??r.t)<t);a.deepEqual(z(A),z(C),'exact prior '+k);prefix[k]=z(A).length;
}
for(const k of ['training','queries']){
 const z=v=>v.custodyRelationLive.flatMap(r=>r[k]??[]).filter(z=>(z.record?.end??z.observation?.end)<t);a.deepEqual(z(A),z(C),'exact earlier '+k);prefix['private-'+k]=z(A).length;
}
const q=x.result.priorObservation,o=q.observation,model=A.custodyRelationLive.find(r=>r.scope.actor===actor&&r.scope.epoch===o.epoch);a.ok(model);a.deepEqual(model.queries.find(z=>z.observation.target===o.target&&z.observation.end===o.end),q);a.ok(q.supported&&q.delta===-1&&o.end<t&&q.probabilities[0]>=.75&&q.probabilities[0]>q.base.probabilities[0]);a.equal(o.target,x.result.choice.origin.objectId);a.ok(!x.args.previousTargets.includes(o.target));
const supporting=q.local.examples.flatMap(g=>g.events).map(id=>model.training.find(z=>z.record.event===id&&z.record.end<o.begin));a.ok(supporting.every(Boolean));a.ok(supporting.every(z=>z.record.target!==o.target&&z.record.relation===o.relation));
function physical(d,c){
 const g=d.rows.filter(z=>same(z.row.token,c.row.token)),r=g.find(z=>z.row.kind==='request'),b=g.find(z=>z.row.kind==='dispatch-return');if(!r||!b)return null;
 const before=d.goalSnapshots.find(z=>z.actor===c.actorId&&z.t===r.t&&z.phase==='decision'&&same(z.action,c.row.request)&&z.at===r.row.start.at),after=d.goalSnapshots.find(z=>z.actor===c.actorId&&z.t===c.t&&z.phase==='completion'&&z.receipt?.eventId===c.row.eventId&&same(z.receipt.token,c.row.token));
 const receipt=attestPhysicalDelta({actor:c.actorId,session:c.row.token.session,epoch:c.row.token.epoch,scene:c.row.end.scene},r,b,c,before,after);
 return receipt?{receipt,request:r,dispatch:b,completion:c,before:before.inventory,after:after.inventory}:null;
}
const peer=A.rows.filter(c=>c.actorId===o.subject&&c.t>o.begin&&c.t<=o.end&&c.row.kind==='completion'&&c.row.request?.targetId===o.target).map(c=>physical(A,c)).filter(Boolean);
a.equal(peer.length,1);a.equal(peer[0].receipt.delta,-1);a.equal(peer[0].completion.row.request.type,'release');
function routeReceipt(d,g){
 const rs=d.rows.filter(r=>r.actorId===g.actor&&r.t===g.t&&r.row.kind==='request').map(r=>d.rows.filter(z=>same(z.row.token,r.row.token))).filter(z=>z.some(c=>c.row.kind==='completion'&&same(c.row.request,g.actual)));a.equal(rs.length,1);
 const group=rs[0],r=group.find(z=>z.row.kind==='request'),b=group.find(z=>z.row.kind==='dispatch-return'),c=group.find(z=>z.row.kind==='completion');
 a.ok(r&&b&&c);a.equal(c.row.link,'exact-active-or-synchronous-request');a.equal(c.row.token.actor,actor);a.deepEqual(c.row.request,g.actual);a.equal(r.row.start.scene,g.scope.scene);a.equal(c.row.end.scene,g.scope.scene);a.equal(c.row.end.epoch,g.scope.epoch);
 const source=g.args.choices[g.selected].origin,paid=c.row.result.durationSeconds??0,progress=dist(r.row.start.position,source.position)-dist(c.row.end.position,source.position);
 if(paid>0){a.ok(b.row.admitted&&!b.row.threw&&r.row.recordSequence<b.row.recordSequence&&b.row.recordSequence<c.row.recordSequence);a.deepEqual(b.row.normalizedRequest,g.actual);a.ok(paid<=c.row.end.at-r.row.start.at+1e-8);}
 else a.ok(b.row.admitted===false);
 const arrived=paid>0&&c.row.result.ok===true&&c.row.result.code==='ARRIVED'&&c.row.arrival?.reported===true&&c.row.result.distance>0&&dist(c.row.end.position,source.position)<=80&&progress>20;
 const f=d.selfCustodyFrames.find(z=>z.actor===actor&&z.epoch===g.scope.epoch&&z.scene===g.scope.scene&&z.t>=c.t&&z.t-c.t<=15);
 const visible=!!f?.objects.some(z=>z.id===source.objectId&&z.motion==='still'&&same(z.position,source.position)&&dist(z.position,f.position)<=80);
 return {source,request:r,dispatch:b,completion:c,result:c.row.result,paid,progress,arrived,positiveAtArrival:arrived&&visible,arrivalFrame:f?{t:f.t,position:f.position}:null};
}
const active=routeReceipt(A,x),control=routeReceipt(C,y);
function subsequent(d){const actions=d.rows.filter(c=>c.actorId===actor&&c.t>t&&c.row.kind==='completion'&&c.row.request?.targetId===o.target).map(c=>physical(d,c)).filter(Boolean);return {firstPaid:actions[0]??null,firstCustody:actions.find(z=>z.receipt.delta===1)??null,all:actions.map(z=>({t:z.completion.t,request:z.completion.row.request,result:z.completion.row.result,delta:z.receipt.delta}))};}
const laterA=subsequent(A),laterC=subsequent(C),summary={seed:A.site.ecologySeed,t,at:x.args.at,actor,observation:o,learnedProbability:q.probabilities[0],ownEvidence:supporting,actualPeerRelease:peer[0],prefix,active,control,activeLaterContact:laterA,controlLaterContact:laterC,scoreGap:x.result.scoreGap,ownPaidExamples:x.result.ownPaidCustodyExamples};
fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify({seed:summary.seed,at:summary.at,actor,observedTarget:o.target,learnedProbability:summary.learnedProbability,priorTargets:q.local.distinct,prefix,active:{paid:active.paid,arrived:active.arrived,positiveAtArrival:active.positiveAtArrival,source:active.source.objectId,result:active.result},control:{paid:control.paid,arrived:control.arrived,positiveAtArrival:control.positiveAtArrival,source:control.source.objectId,result:control.result},activeLater:laterA.all,controlLater:laterC.all}));
