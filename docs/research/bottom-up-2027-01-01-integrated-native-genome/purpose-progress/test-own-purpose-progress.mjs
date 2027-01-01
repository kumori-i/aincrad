import a from 'node:assert/strict';import {createOwnPurposeProgress as create} from './own-purpose-progress.mjs';
const s={actor:'one',session:'capture1',epoch:0,scene:'scene'},p=(x,y=0)=>({x,y}),goal=p(1000),purpose='intention:1',mk=(event,x,y,after=x,code=false)=>({...s,purpose,event,startedAt:event*15,endedAt:event*15+12,paid:12,goal,waypoint:p(500,y),before:p(x),after:p(after),arrived:code});
const base=[mk(1,100,0,110),mk(2,102,20,110),mk(3,105,20,112)],q={...s,at:59,purpose,goal,position:p(108)};
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++};
const newM=()=>create(s,{meaningfulProgress:20,minimumRemaining:80},(_,e)=>e);
function run(rows=base){const m=newM();for(const r of rows)m.receive(structuredClone(r));return m}
const m=run(),z=m.query(q);eq(z.reason,'reconsider-purpose');eq(z.authority,false);eq(z.requiresGenuineAlternative,true);eq(z.paid,36);eq(z.paidClosing,25);eq(z.netClosing,8);eq(z.distinctWaypoints,2);
for(const [k,v] of Object.entries({actor:'other',session:'other',epoch:1,scene:'other',at:-1}))eq(m.query({...q,[k]:v}).reason,'scope-or-invalid');
eq(m.query({...q,at:600}).reason,'insufficient-paid-purpose-work');eq(m.query({...q,at:57}).reason,'insufficient-paid-purpose-work');eq(m.query({...q,purpose:'other'}).reason,'insufficient-paid-purpose-work');eq(m.query({...q,goal:p(999)}).reason,'insufficient-paid-purpose-work');eq(m.query({...q,position:p(950)}).reason,'near-purpose');eq(m.query({...q,position:p(130)}).reason,'purpose-still-progressing');
function reason(edit,expected){const rows=structuredClone(base);edit(rows);eq(run(rows).query(q).reason,expected);}
reason(x=>x.pop(),'insufficient-paid-purpose-work');reason(x=>x[1].actor='peer','insufficient-paid-purpose-work');reason(x=>x[1].session='peer','insufficient-paid-purpose-work');reason(x=>x[1].epoch=1,'insufficient-paid-purpose-work');reason(x=>x[1].scene='other','insufficient-paid-purpose-work');reason(x=>x[1].event=1,'insufficient-paid-purpose-work');reason(x=>x[1].paid=0,'insufficient-paid-purpose-work');reason(x=>x[1].paid=13,'insufficient-paid-purpose-work');reason(x=>x[1].paid=7,'insufficient-paid-purpose-work');reason(x=>x[1].startedAt=25,'insufficient-paid-purpose-work');reason(x=>x[2].after=p(150),'purpose-still-progressing');reason(x=>x[2].arrived=true,'purpose-still-progressing');reason(x=>x.forEach(r=>r.waypoint=p(500)),'same-waypoint-only');
m.close();eq(m.inspect(),[]);eq(m.query(q).reason,'scope-or-invalid');
console.log(checks+' own purpose-progress guards passed');
