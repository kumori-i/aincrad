import fs from 'node:fs';import a from 'node:assert/strict';
import {createOwnPurposeProgress} from './own-purpose-progress.mjs';
const d=JSON.parse(fs.readFileSync(process.argv[2])),out=[];
const id=p=>JSON.stringify([p.kind,p.sourceId,p.techniqueId]),scope=x=>({actor:x.actor,session:x.session,epoch:x.epoch,scene:x.scene});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);const by=new Map();let checks=0;
for(const actor of d.final.map(x=>x.id)){
 const plans=d.routePlans.filter(x=>x.scope.actor===actor),receipts=d.routePaidPaths.filter(x=>x.actor===actor).sort((a,b)=>a.endedAt-b.endedAt);
 let cursor=0;const signals=[],reasons={};let queries=0;
 for(const p of plans){
  const s=p.scope,k=JSON.stringify(s);if(!by.has(k))by.set(k,createOwnPurposeProgress(s,{meaningfulProgress:20,minimumRemaining:80},(_,r)=>r));
  const m=by.get(k);
  while(cursor<receipts.length&&receipts[cursor].endedAt<p.at){
   const r=receipts[cursor++],sx=scope(r);const rx=JSON.stringify(sx);
   if(!by.has(rx))by.set(rx,createOwnPurposeProgress(sx,{meaningfulProgress:20,minimumRemaining:80},(_,e)=>e));
   const result=by.get(rx).receive({...sx,purpose:id(r.purpose),event:r.event,startedAt:r.startedAt,endedAt:r.endedAt,paid:r.paid,goal:r.point,waypoint:r.target,before:r.before,after:r.after,arrived:r.code==='ARRIVED'});
   a.ok(result);checks++;
  }
  const paid=receipts.find(x=>x.t===p.t);if(!paid)continue;
  const query={...s,purpose:id(p.purpose),at:p.at,goal:p.point,position:paid.before},z=m.query(query);
  reasons[z.reason]=(reasons[z.reason]??0)+1;queries++;
  if(z.reason==='reconsider-purpose'){
   for(const e of z.evidence){a.ok(e.endedAt<query.at);checks++;}
   const previousBody=d.bodySamples.filter(x=>x.actor===actor&&x.t<p.t).at(-1);
   signals.push({actor,t:p.t,query,signal:z,earlierBodySnapshot:previousBody?{t:previousBody.t,body:previousBody.body}:null,postChoiceOnly:{event:paid.event,code:paid.code,paid:paid.paid,actualClosing:dist(paid.before,paid.point)-dist(paid.after,paid.point)}});
  }
 }
 out.push({actor,queries,reasons,signals});
}
const result={checks,out,policyChanged:false,scope:'Retrospective filter using only earlier own paid purpose receipts; body snapshots and later outcome are diagnostics, neither part of query nor authority.'};fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(out.map(x=>({...x,signals:x.signals.map(s=>({t:s.t,distance:s.signal.distance,net:s.signal.netClosing,paid:s.signal.paid,latest:s.signal.lastClosing,next:s.postChoiceOnly.actualClosing,body:s.earlierBodySnapshot?.body}))})),null,2));
