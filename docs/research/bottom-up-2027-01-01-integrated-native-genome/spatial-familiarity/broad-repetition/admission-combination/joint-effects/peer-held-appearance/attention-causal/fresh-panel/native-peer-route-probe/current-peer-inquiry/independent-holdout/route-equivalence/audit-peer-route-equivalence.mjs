import fs from 'node:fs';import a from 'node:assert/strict';
const [active,control,gate]=process.argv.slice(3,6).map(p=>JSON.parse(fs.readFileSync(p)));let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
eq(active.seed,gate.seed);eq(control.seed,gate.seed);ok(gate.gate);
const arms=[active,control].map((d,i)=>{const e=gate.arms[i].paid.receipt,actor=gate.gate.actor;
 const rows=d.paymentRows.filter(r=>r.actor===actor&&r.eventId===e.event&&r.epoch===gate.gate.prior.epoch);eq(rows.length,1);const r=rows[0];
 eq(r.action,gate.arms[i].paid.request);eq(r.endedAt,e.endAt);eq(r.end,e.endPosition);eq(r.code,e.result.code);ok(r.paidSeconds>0);return r;});
const [x,y]=arms,rx=x.routeWitness,ry=y.routeWitness,stable=rx.status==='stable-admitted-plan'&&ry.status==='stable-admitted-plan';let compare=null;
if(stable){let shared=0;while(shared<rx.waypoints.length&&shared<ry.waypoints.length&&same(rx.waypoints[shared],ry.waypoints[shared]))shared++;
 const beforeX=rx.index===null?null:rx.waypoints.slice(0,rx.index),beforeY=ry.index===null?null:ry.waypoints.slice(0,ry.index);
 compare={sameInitialPlan:same(rx.waypoints,ry.waypoints),sharedLeadingWaypoints:shared,activeLength:rx.waypoints.length,controlLength:ry.waypoints.length,activeReachedIndex:rx.index,controlReachedIndex:ry.index,sameReachedPrefix:same(beforeX,beforeY),activeCurrentWaypoint:rx.waypoints[rx.index]??null,controlCurrentWaypoint:ry.waypoints[ry.index]??null,sameCurrentWaypoint:same(rx.waypoints[rx.index],ry.waypoints[ry.index]),samePaidEnd:same(x.end,y.end),samePaidSeconds:x.paidSeconds===y.paidSeconds,samePropelledDistance:x.propelledDistance===y.propelledDistance};}
const result={checks,authority:false,seed:gate.seed,actor:gate.gate.actor,gateAt:gate.gate.at,prefixChecks:[active.checks,control.checks],prefixFields:[active.prefixFields,control.prefixFields],arms,comparison:compare};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
