// Actual prior-independent native matched path witness. Payment audit
// established identical 57-field behavior against the uninstrumented
// ordinary resource-rich heldout life. Path facts separately checked
// against independently recorded native admission/completion metadata.
import fs from 'node:fs';import a from 'node:assert/strict';
const [raw,proof]=process.argv.slice(3,5).map(x=>JSON.parse(fs.readFileSync(x)));let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),pt=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
eq(raw.site.ecologySeed,proof.seed);eq(raw.plannedSeconds,600);eq(raw.jointArm,'withheld');eq(proof.prefixFields,57);eq(proof.summary.completed,proof.paymentRows.length);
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
const result={checks,seed:proof.seed,authority:false,recorded:records.length,stable:records.filter(r=>r.routeWitness.status==='stable-admitted-plan').length,blockedWithExactPlannedSegment:records.filter(r=>r.routeWitness.blockedSegment).length,records};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,records:undefined}));
