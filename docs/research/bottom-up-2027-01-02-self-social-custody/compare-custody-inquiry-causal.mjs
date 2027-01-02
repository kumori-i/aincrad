// Actual matched native choice only. The social observation is withheld
// for one real optional menu, not the physical world or own skill.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {attestPhysicalDelta} from './host/native-custody-relation-port.mjs';
const [out,activePath,controlPath]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),A=read(activePath),C=read(controlPath),key=x=>JSON.stringify(x),same=(a,b)=>key(a)===key(b);
a.deepEqual(A.site,C.site);
const as=A.custodyRelationDecisions??[],cs=C.custodyRelationDecisions??[];
if(!as.length&&!cs.length){
 const r={seed:A.site.ecologySeed,reason:'no-natural-prospective-inquiry',activeOffers:A.custodyRelationOffers?.length??0,controlOffers:C.custodyRelationOffers?.length??0};fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log(r);process.exit(0);
}
a.equal(as.length,1);a.equal(cs.length,1);const x=as[0],y=cs[0],t=x.t,actor=x.actor;a.equal(y.t,t);a.equal(y.actor,actor);a.deepEqual(x.scope,y.scope);a.deepEqual(x.args,y.args);a.deepEqual(x.result,y.result);a.equal(x.result.reason,'eligible-observed-custody-inquiry');a.ok(x.exact&&y.exact);a.equal(x.actualNeed,'understanding');a.equal(y.actualNeed,'understanding');a.equal(x.selected,x.result.index);a.equal(y.selected,0);a.equal(y.withheld.reason,'no-novel-positive-loose-supported-alternative');
const prefix={};for(const k of ['frames','heldHandlingFrames','selfCustodyFrames','rows','decisions','goalSnapshots','availabilityEvents','metabolicReceipts','digestiveTransfers','availabilityQueries','menus','menuBodies','contacts']){
 const z=v=>(v[k]??[]).filter(r=>(r.endTick??r.t)<t);a.deepEqual(z(A),z(C),'exact preceding '+k);prefix[k]=z(A).length;
}
for(const k of ['training','queries']){
 const z=v=>v.custodyRelationLive.flatMap(r=>r[k]??[]).filter(q=>(q.record?.end??q.observation?.end)<t);a.deepEqual(z(A),z(C),'exact preceding private '+k);prefix['custody-'+k]=z(A).length;
}
const q=x.result.priorObservation,o=q.observation,port=A.custodyRelationLive.find(r=>r.scope.actor===actor&&r.scope.epoch===o.epoch);a.ok(port);a.deepEqual(port.queries.find(v=>v.observation.target===o.target&&v.observation.end===o.end),q);a.ok(q.supported&&q.delta===-1&&o.end<t&&q.probabilities[0]>=.75&&q.probabilities[0]>q.base.probabilities[0]);a.equal(o.target,x.actual.targetId);a.ok(!x.args.previousTargets.includes(o.target));
const supporting=q.local.examples.flatMap(g=>g.events).map(id=>port.training.find(z=>z.record.event===id&&z.record.end<o.begin));a.ok(supporting.every(Boolean));a.ok(supporting.every(z=>z.record.target!==o.target&&z.record.relation===o.relation));
function physical(d,c){
 const rs=d.rows.filter(z=>same(z.row.token,c.row.token)),r=rs.find(z=>z.row.kind==='request'),b=rs.find(z=>z.row.kind==='dispatch-return');if(!r||!b)return null;
 const before=d.goalSnapshots.find(z=>z.actor===c.actorId&&z.t===r.t&&z.phase==='decision'&&same(z.action,c.row.request)&&z.at===r.row.start.at),after=d.goalSnapshots.find(z=>z.actor===c.actorId&&z.t===c.t&&z.phase==='completion'&&z.receipt?.eventId===c.row.eventId&&same(z.receipt.token,c.row.token));
 const receipt=attestPhysicalDelta({actor:c.actorId,session:c.row.token.session,epoch:c.row.token.epoch,scene:c.row.end.scene},r,b,c,before,after);
 return receipt?{receipt,request:r,dispatch:b,completion:c,beforeInventory:before.inventory,afterInventory:after.inventory}:null;
}
function selectedReceipt(d,g){
 const rs=d.rows.filter(z=>z.actorId===g.actor&&z.t===g.t&&z.row.kind==='request').map(r=>d.rows.filter(c=>same(c.row.token,r.row.token))).filter(rs=>rs.some(c=>c.row.kind==='completion'&&same(c.row.request,g.actual)));a.equal(rs.length,1);
 const group=rs[0],c=group.find(z=>z.row.kind==='completion'),p=physical(d,c);if(p)return {...p,paid:p.receipt.paid,result:c.row.result};
 const b=group.find(z=>z.row.kind==='dispatch-return');a.ok(b&&b.row.admitted===false&&b.row.synchronousCompletion===true);a.equal(c.row.result.durationSeconds??0,0);return {paid:0,result:c.row.result,completion:c,dispatch:b};
}
const peer=A.rows.filter(c=>c.actorId===o.subject&&c.t>o.begin&&c.t<=o.end&&c.row.kind==='completion'&&c.row.request?.targetId===o.target).map(c=>physical(A,c)).filter(Boolean);
a.equal(peer.length,1);a.equal(peer[0].receipt.delta,-1);a.equal(peer[0].completion.row.request.type,'release');
const aa=selectedReceipt(A,x),cc=selectedReceipt(C,y),later=C.rows.filter(c=>c.actorId===actor&&c.t>t&&c.row.kind==='completion'&&c.row.request?.targetId===o.target).map(c=>physical(C,c)).filter(z=>z?.receipt.delta===1)[0]??null;
const summary={seed:A.site.ecologySeed,t,at:x.args.at,actor,observation:o,learnedProbability:q.probabilities[0],ownEvidence:supporting,actualPeerPaidRelease:peer[0],prefix,active:{actual:x.actual,...aa},control:{actual:y.actual,...cc},controlLaterSameIdentity:later,scoreGap:x.result.scoreGap,ownPaidExamples:x.result.ownPaidCustodyExamples};
fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify({seed:summary.seed,t,at:summary.at,actor,learnedProbability:summary.learnedProbability,peer:o.subject,priorTargets:q.local.distinct,prefix,active:{actual:x.actual,paid:aa.paid,result:aa.result},control:{actual:y.actual,paid:cc.paid,result:cc.result},controlLaterSameIdentity:later?.completion.t??null}));
