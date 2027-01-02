import fs from 'node:fs';import a from 'node:assert/strict';import {sampleReceipt} from './native-loose-port.mjs';
const [out,...files]=process.argv.slice(2),lives=[];let checks=0;
for(const f of files){
 const d=JSON.parse(fs.readFileSync(f)),finished=d.metabolicReceipts.filter(x=>x.request.type==='sample'&&x.receipt.result.finishedMaterial===true),proofs=[],attempts=[];
 for(const x of finished){const p=sampleReceipt(d.rows.filter(y=>JSON.stringify(y.row.token)===JSON.stringify(x.receipt.token)));a.ok(p);a.equal(p.target,x.request.targetId);checks+=2;proofs.push({actor:x.actor,target:p.target,at:p.at,event:p.event,ingestion:p.ingestion});
  for(const g of d.goalSnapshots.filter(g=>g.actor===x.actor&&g.phase==='decision'&&g.at>p.at&&g.technique?.sourceId===p.target&&g.run?.cursor===0)){
   const sightings=d.menus.filter(m=>m.view.actor===g.actor&&m.at>p.at&&m.at<g.at&&m.view.objects.some(o=>o.id===p.target));
   const contactSights=d.contacts.filter(m=>m.actorId===g.actor&&m.start.elapsed>p.at&&m.start.elapsed<g.at&&m.start.objects.some(o=>o.id===p.target));
   if(sightings.length||contactSights.length)continue;
   const req=d.rows.find(y=>y.actorId===g.actor&&y.t===g.t&&y.row.kind==='request'),end=req&&d.rows.find(y=>JSON.stringify(y.row.token)===JSON.stringify(req.row.token)&&y.row.kind==='completion'),paid=end&&d.accessPayments.find(y=>y.actor===g.actor&&y.payment.event===end.row.eventId)?.payment.paidSeconds;
   attempts.push({actor:g.actor,at:g.at,t:g.t,body:g.body,source:p.target,sourceConsumedAt:p.at,sourceConsumedEvent:p.event,goal:g.technique.id,action:g.action,code:end?.row.result.code??null,paid:paid??null});
  }
 }
 lives.push({seed:d.site.ecologySeed,seconds:d.seconds,finished:proofs.length,attempts:attempts.length,paid:attempts.reduce((s,x)=>s+(x.paid??0),0),proofs,rows:attempts,note:'Potential obsolete pursuit from receipt plus logged observations; absence from sparse later logs is not proof of no fresh actual sight. Live native port independently binds exact direct sight.'});
}
const z={checks,lives};fs.writeFileSync(out,JSON.stringify(z,null,2)+'\n');console.log(JSON.stringify({checks,lives:lives.map(({seed,seconds,finished,attempts,paid})=>({seed,seconds,finished,attempts,paid}))}));
