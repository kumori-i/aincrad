import a from 'node:assert/strict';import fs from 'node:fs';
const r=p=>JSON.parse(fs.readFileSync(p)),norm=o=>JSON.parse(JSON.stringify(o,(k,v)=>['worldId','stallQuestion','stallGate'].includes(k)?undefined:v)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let checks=0;const test=(s,f)=>{f();checks++;console.log('PASS',s)};
function getMove(j,g,action){
 const req=j.rows.find(x=>x.actorId===g.entry.view.actor&&x.t===g.entry.t&&x.row.kind==='dispatch-return'&&eq(x.row.normalizedRequest,action));
 if(!req)return null;const token=req.row.token,begin=j.rows.find(x=>x.row.kind==='request'&&eq(x.row.token,token)),finish=j.rows.find(x=>x.row.kind==='completion'&&eq(x.row.token,token));
 return {begin:begin?.row,dispatch:req.row,finish:finish?.row};
}
const out=[];
for(const i of [0,2,4]){
 const s=r('shadow-'+i+'.json'),b=r('active-'+i+'.json'),old=r('../aincrad-native-route-active-20261226/active-'+i+'.json');
 test('site '+i+' shadow matches prior active route experiment',()=>{for(const k of Object.keys(old))a.deepEqual(norm(s[k]),norm(old[k]));a.deepEqual(s.proofDiagnostics,[]);a.deepEqual(b.proofDiagnostics,[]);});
 const g=b.stallGate,h=s.stallGate;
 if(!g||!h){test('site '+i+' no eligible gate identical',()=>{a.equal(g,h);a.deepEqual(norm(s),norm(b));});out.push({i,status:'no gate'});continue;}
 test('site '+i+' exact shared gate and receipt prefix',()=>{a.deepEqual(norm(g.entry),norm(h.entry));a.deepEqual(g.stall,h.stall);a.deepEqual(g.base,h.base);a.deepEqual(norm(b.rows.filter(x=>x.t<g.entry.t)),norm(s.rows.filter(x=>x.t<g.entry.t)));a.equal(g.need,'understanding');a.equal(h.need,'understanding');a.deepEqual(g.actual,g.stall.action);a.deepEqual(h.actual,h.base.action);});
 const actor=g.entry.view.actor,q=g.stall.receipt;
 test('site '+i+' exact earlier paid stall and currently observed target',()=>{const receipt=b.rows.find(x=>x.actorId===actor&&x.row.kind==='completion'&&x.row.eventId===q.eventId);
  a.ok(receipt&&receipt.row.result.code==='ACTION_TIMEOUT'&&receipt.row.result.durationSeconds>=11.95);a.equal(receipt.row.end.at,q.at);a.deepEqual(receipt.row.end.position,q.finish);a.ok(g.entry.at-q.at<=8&&g.entry.at>q.at);a.equal(q.epoch,g.entry.view.epoch);a.equal(q.scene,g.entry.view.scene);a.equal(g.stall.observation.scene,q.scene);a.deepEqual({x:g.stall.observation.x,y:g.stall.observation.y},g.stall.action.target);a.ok(g.entry.at-g.stall.observation.observedAt<=2&&g.stall.observation.observedAt<=g.entry.at);});
 const am=getMove(b,g,g.actual),sm=getMove(s,h,h.actual);
 test('site '+i+' actual action and admission receipts',()=>{for(const m of [am,sm]){a.ok(m?.begin&&m.dispatch);a.equal(m.begin.start.at,g.entry.at);a.equal(m.dispatch.admitted,true);a.equal(m.dispatch.threw,false);if(m.finish){a.ok(m.finish.result.durationSeconds>0);a.equal(m.finish.link,'exact-active-or-synchronous-request');a.deepEqual(m.finish.request,m.dispatch.normalizedRequest);}}});
 const short=m=>m?.finish?{actor,action:m.finish.request,result:m.finish.result,endAt:m.finish.end.at,net:dist(m.begin.start.position,m.finish.end.position),towardStall:dist(m.begin.start.position,q.target)-dist(m.finish.end.position,q.target),left:dist(m.finish.end.position,q.target)}:null;
 const later=j=>j.rows.filter(x=>x.actorId===actor&&x.row.kind==='completion'&&x.row.end.at>g.entry.at&&x.row.request.type==='swim').map(x=>({at:x.row.end.at,request:x.row.request,result:x.row.result}));
 out.push({i,status:'changed option',actor,at:g.entry.at,stall:q,active:short(am),shadow:short(sm),laterActive:later(b),laterShadow:later(s)});
}
fs.writeFileSync('summary.json',JSON.stringify({checks,cases:out},null,2)+'\n');console.log(JSON.stringify({checks,cases:out},null,2));
