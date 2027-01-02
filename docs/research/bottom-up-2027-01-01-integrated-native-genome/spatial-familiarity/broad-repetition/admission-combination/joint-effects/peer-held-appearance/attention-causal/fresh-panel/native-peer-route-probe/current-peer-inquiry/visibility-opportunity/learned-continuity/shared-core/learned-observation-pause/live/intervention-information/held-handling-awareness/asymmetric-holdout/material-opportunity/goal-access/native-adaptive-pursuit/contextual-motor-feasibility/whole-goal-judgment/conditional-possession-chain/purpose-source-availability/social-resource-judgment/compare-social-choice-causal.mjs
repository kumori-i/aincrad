// Native paired causal optional choice. The observer's own calibrated belief
// is the intervention. Evaluate peer and own terminal receipts only here.
import fs from 'node:fs';import zlib from 'node:zlib';import assert from 'node:assert/strict';
const [out,activeFile,controlFile]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),A=read(activeFile),C=read(controlFile),key=x=>JSON.stringify(x),same=(a,b)=>key(a)===key(b);
assert.equal(A.site.ecologySeed,C.site.ecologySeed);assert.deepEqual(A.site,C.site);
const ax=A.socialResourceDecisions??[],cx=C.socialResourceDecisions??[];
if(!ax.length&&!cx.length){fs.writeFileSync(out,JSON.stringify({seed:A.site.ecologySeed,reason:'no-prospective-native-social-gate',activeOffers:A.socialResourceOffers?.length??0,controlOffers:C.socialResourceOffers?.length??0},null,2)+'\n');console.log('No prospective native social gate');process.exit(0);}
assert.equal(ax.length,1);assert.equal(cx.length,1);const a=ax[0],c=cx[0],t=a.t,actor=a.actor;
assert.equal(t,c.t);assert.equal(actor,c.actor);assert.deepEqual(a.scope,c.scope);assert.deepEqual(a.args,c.args);assert.deepEqual(a.result,c.result);assert.equal(a.result.reason,'eligible-tentative-social-alternative');assert(a.exact&&c.exact);assert.equal(a.actualNeed,'understanding');assert.equal(c.actualNeed,'understanding');assert.equal(a.selected,a.result.index);assert.equal(c.selected,0);assert.equal(c.withheld.reason,'no-earlier-calibrated-social-expectation');
const prefix={};for(const k of ['frames','heldHandlingFrames','rows','decisions','goalSnapshots','availabilityEvents','metabolicReceipts','digestiveTransfers','availabilityQueries']){
 const x=A[k].filter(v=>v.t<t),y=C[k].filter(v=>v.t<t);assert.deepEqual(x,y,k+' preceding records');prefix[k]=x.length;
}
for(const p of ['training','queries','sights','calibrations','calibratedQueries']){
 const select=d=>d.peerResourceLive.flatMap(r=>r[p]??[]).filter(x=>(x.end??x.t)<t);
 assert.deepEqual(select(A),select(C),'earlier live '+p);prefix['live-'+p]=select(A).length;
}
function exact(d,g){
 const group=d.rows.filter(x=>x.actorId===actor&&x.t===t&&x.row.kind==='request');
 const matches=group.map(x=>d.rows.filter(y=>same(y.row.token,x.row.token))).filter(rs=>rs.some(x=>x.row.kind==='completion'&&same(x.row.request,g.actual)));
 assert.equal(matches.length,1);const rs=matches[0],req=rs.find(x=>x.row.kind==='request'),dispatch=rs.find(x=>x.row.kind==='dispatch-return'),finish=rs.find(x=>x.row.kind==='completion');
 assert(req&&dispatch&&finish);assert.equal(req.t,t);assert.equal(finish.row.link,'exact-active-or-synchronous-request');assert.equal(finish.row.token.actor,actor);
 assert(same(g.actual,finish.row.request));assert.equal(req.row.start.scene,g.scope.scene);assert.equal(finish.row.end.scene,g.scope.scene);assert.equal(finish.row.end.epoch,g.scope.epoch);
 const before=d.goalSnapshots.find(x=>x.actor===actor&&x.t===t&&x.phase==='decision'&&same(x.action,g.actual)),after=d.goalSnapshots.find(x=>x.actor===actor&&x.phase==='completion'&&x.receipt?.eventId===finish.row.eventId);
 assert(before&&after);assert.deepEqual(after.receipt.result,finish.row.result);
 const paid=finish.row.result.durationSeconds??0;
 if(paid>0){assert(dispatch.row.admitted===true&&!dispatch.row.threw);assert(req.row.recordSequence<dispatch.row.recordSequence&&dispatch.row.recordSequence<finish.row.recordSequence);assert(paid<=finish.row.end.at-req.row.start.at+1e-8);}
 else assert(dispatch.row.admitted===false&&dispatch.row.synchronousCompletion===true);
 const ownCustody=g.actual.type==='grasp'&&finish.row.result.ok===true&&finish.row.result.code==='object_held'&&paid>0&&finish.row.result.materialId===g.actual.targetId&&!before.inventory.includes(g.actual.targetId)&&same(after.inventory,[...before.inventory,g.actual.targetId]);
 return {request:req,dispatch,finish,beforeInventory:before.inventory,afterInventory:after.inventory,paid,ownCustody};
}
const aa=exact(A,a),cc=exact(C,c),b=a.args.belief,observer=A.peerResourceLive.find(r=>r.scope.actor===actor),q=observer.queries.find(x=>x.target===b.target&&x.end===b.end),estimate=observer.calibratedQueries.find(x=>x.target===b.target&&x.end===b.end);
assert(q&&estimate);assert.deepEqual(estimate.selected,b.selection);assert(q.end<t);
const last=q.observed.frames.at(-1).t,matches=A.rows.filter(x=>x.actorId===q.peer&&x.row.kind==='completion'&&x.row.request.targetId===q.target&&x.t>last&&x.t-last<=15);
const peerTerminal=matches.length===1?matches[0]:null,ownWitness=peerTerminal?A.availabilityEvents.find(x=>x.actor===q.peer&&x.record.event===peerTerminal.row.eventId&&x.record.target===q.target&&x.result.reason==='retained-own-completed-consumption'):null;
const summary={seed:A.site.ecologySeed,t,at:a.args.at,actor,query:q,estimate,peerTerminal,independentPeerFinish:ownWitness?.record??null,priorStreams:prefix,active:{actual:a.actual,result:aa.finish.row.result,paid:aa.paid,ownCustody:aa.ownCustody,receipt:aa},control:{actual:c.actual,result:cc.finish.row.result,paid:cc.paid,ownCustody:cc.ownCustody,receipt:cc},ownPhysicalExamples:a.result.ownPhysicalExamples,scoreGap:a.result.scoreGap};
fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify({seed:summary.seed,t,at:summary.at,actor,target:q.target,peer:q.peer,belief:estimate.selected.probability,expert:estimate.selected.selected,independentPeerFinish:!!ownWitness,prefix,active:{actual:a.actual,result:aa.finish.row.result,paid:aa.paid,ownCustody:aa.ownCustody},control:{actual:c.actual,result:cc.finish.row.result,paid:cc.paid}}));
