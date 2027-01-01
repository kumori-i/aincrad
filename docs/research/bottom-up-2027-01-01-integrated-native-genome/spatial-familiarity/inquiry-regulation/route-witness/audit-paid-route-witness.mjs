// The ordinary native trace and exact movement payments must reproduce the
// original probe. Additional route details are strictly measurements of
// the actor's actual admitted observed-map planner route.
import fs from 'node:fs';import a from 'node:assert/strict';
const [raw,proof,previous,repeat]=process.argv.slice(3,7).map(x=>JSON.parse(fs.readFileSync(x)));
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),key=JSON.stringify,pt=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const old=proof.paymentRows.map(({routeWitness,...r})=>r);eq(old,previous.paymentRows);eq(proof.summary,previous.summary);eq(proof.prefixFields,56);eq(proof.prefixHash,previous.prefixHash);eq(proof.stats,previous.stats);
const records=[];
for(const r of proof.paymentRows){
 const cc=raw.rows.filter(x=>x.actorId===r.actor&&x.row.kind==='completion'&&x.row.eventId===r.eventId&&x.row.token?.epoch===r.epoch);eq(cc.length,1);
 const c=cc[0],dis=raw.rows.find(x=>x.actorId===r.actor&&x.row.kind==='dispatch-return'&&same(x.row.token,c.row.token));ok(dis?.row.admitted);
 const w=r.routeWitness;ok(w&&['stable-admitted-plan','unavailable-or-changed'].includes(w.status));
 if(w.status!=='stable-admitted-plan'){eq(w.waypoints,null);eq(w.index,null);eq(w.blockedSegment,null);records.push(r);continue;}
 ok(Array.isArray(w.waypoints)&&w.waypoints.length>0&&w.waypoints.length<=128&&w.waypoints.every(pt));eq(w.waypoints.length,dis.row.route.length);eq(w.waypoints.length,c.row.route.length);eq(w.waypoints.at(-1),dis.row.route.endpoint);eq(w.waypoints.at(-1),c.row.route.endpoint);eq(w.index,c.row.route.index);
 if(w.blockedSegment){eq(r.code,'ROUTE_BLOCKED');ok(w.index>=0&&w.index<w.waypoints.length);eq(w.blockedSegment.to,w.waypoints[w.index]);eq(w.blockedSegment.from,w.index>0?w.waypoints[w.index-1]:r.start);}
 if(r.code==='ARRIVED')eq(w.blockedSegment,null);
 records.push(r);
}
const groups=[];
for(const group of repeat.repeated){
 const rows=records.filter(r=>r.actor===group.actor&&r.action.type===group.type&&same(r.action.target,group.target));
 let earlier=[];const details=[];
 for(const r of rows){
  const w=r.routeWitness;
  const validPrior=earlier.filter(x=>x.routeWitness.status==='stable-admitted-plan'&&w.status==='stable-admitted-plan');
  const blocked=validPrior.flatMap(x=>x.routeWitness.blockedSegment?[x.routeWitness.blockedSegment]:[]);
  const plannedEdges=w.status==='stable-admitted-plan'?w.waypoints.map((p,i)=>({from:i?w.waypoints[i-1]:r.start,to:p})):[];
  const oldSegmentsInPlan=blocked.filter(b=>plannedEdges.some(p=>same(p,b))).length;
  const oldBlockedWaypointsInPlan=blocked.filter(b=>w.waypoints?.some(p=>same(p,b.to))).length;
  details.push({eventId:r.eventId,startedAt:r.startedAt,code:r.code,paid:r.paidSeconds,plan:w.waypoints,blockedSegment:w.blockedSegment,priorIdenticalPlan:validPrior.some(x=>same(x.routeWitness.waypoints,w.waypoints)),oldSegmentsInPlan,oldBlockedWaypointsInPlan,arrived:r.ok&&r.code==='ARRIVED'});
  if(!r.ok&&r.paidSeconds>0)earlier.push(r);
 }
 groups.push({actor:group.actor,target:group.target,details});
}
const result={checks,seed:proof.seed,authority:false,recorded:records.length,stable:records.filter(r=>r.routeWitness.status==='stable-admitted-plan').length,blockedWithExactPlannedSegment:records.filter(r=>r.routeWitness.blockedSegment).length,groups,records};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,records:undefined,groups:groups.map(g=>({...g,details:g.details.map(({plan,...d})=>({...d,waypoints:plan?.length}))}))}));
