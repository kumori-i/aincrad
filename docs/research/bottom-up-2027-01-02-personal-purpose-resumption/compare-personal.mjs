// Run only for a prospectively eligible actual native choice. Both traces
// must independently pass audit-personal first. Compare before first
// differing action and actual physical cost/outcome, not an intended choice.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
const [out,active,control]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),A=read(active),C=read(control),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
a.equal(A.personalArm,'active');a.equal(C.personalArm,'memory-withheld');a.deepEqual(A.site,C.site);a.equal(A.seconds,C.seconds);
a.equal(A.personalDecisions.length,1);a.equal(C.personalDecisions.length,1);
const g=A.personalDecisions[0],c=C.personalDecisions[0];a.equal(g.t,c.t);a.equal(g.actor,c.actor);a.deepEqual(g.args,c.args);a.deepEqual(g.result,c.result);a.equal(g.result.reason,'eligible-resumed-personal-purpose');a.ok(g.selected>0&&c.selected===0);
a.deepEqual(g.actual,g.result.choice.action);a.deepEqual(c.actual,g.result.base.action);a.ok(!same(g.actual,c.actual));
const t=g.t,actor=g.actor,cut=(d,k)=>d[k].filter(x=>x.t<t);
let fields=0;for(const k of ['decisions','menus','menuBodies','rows','moves','chainReceipts','authenticBodyFeedback','personalEvents','personalOffers','resumeEvents','resumeOffers','custodyApproachOffers','custodyApproachDecisions','goalSnapshots','availabilityEvents','availabilityQueries']){
 if(k==='moves'){a.deepEqual(A.moves.filter(x=>x.endTick<t),C.moves.filter(x=>x.endTick<t));}
 else a.deepEqual(cut(A,k),cut(C,k),k);fields++;
}
function result(d,x){
 const req=d.rows.find(r=>r.actorId===actor&&r.t===t&&r.row.kind==='request'&&same(r.row.request,x.actual));a.ok(req,'actual native request');
 const ledger=d.rows.filter(r=>same(r.row.token,req.row.token)),dispatch=ledger.find(r=>r.row.kind==='dispatch-return'),end=ledger.find(r=>r.row.kind==='completion');a.ok(dispatch);
 let paid=null;if(end){a.ok(dispatch.row.admitted===true&&dispatch.row.threw===false&&end.row.link==='exact-active-or-synchronous-request'&&end.row.result.durationSeconds>0&&end.row.result.durationSeconds<=end.row.end.at-req.row.start.at+1e-8);paid=end.row.result.durationSeconds;}
 const chains=end?d.chainReceipts.filter(y=>y.record.actor===actor&&y.record.session===end.row.token.session&&y.record.epoch===end.row.token.epoch&&y.record.firstEvent===end.row.eventId&&y.record.sourceTarget===x.actual.targetId):[];
 return {actual:x.actual,admitted:dispatch.row.admitted,paid,completion:end?.row.result??null,completedAt:end?.row.end.at??null,bodyChains:chains.map(y=>y.record)};
}
const report={seed:A.site.ecologySeed,t,at:g.args.at,actor,ordinaryPrefixFields:fields,active:result(A,g),withheld:result(C,c)};fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
