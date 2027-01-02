// Separate auditor only. Confirm actual paid peer custody transitions
// after the observation-based detection. Never supply the private
// peer request or outcome to an agent's learning mechanism.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
const [out,obsFile,...files]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),obs=read(obsFile),key=x=>JSON.stringify(x),lives=[];
for(const file of files){
 const d=read(file),p=obs.lives.find(x=>x.seed===d.site.ecologySeed);a.equal(p.rawSha256,d.rawSha256);
 const groups=new Map();for(const x of d.rows){if(!x.row.token)continue;const k=key(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
 const reports=[];
 for(const actor of p.actors)for(const m of actor.moves){
  const rs=d.rows.filter(x=>x.actorId===m.peer&&x.row.kind==='completion'&&x.row.link==='exact-active-or-synchronous-request'&&x.row.request.targetId===m.target&&x.t>m.from&&x.t<=m.to&&x.row.end.scene===m.scene&&x.row.result.ok===true&&x.row.result.durationSeconds>0);
  const qualifying=[];
  for(const c of rs){const g=groups.get(key(c.row.token)),r=g?.find(x=>x.row.kind==='request'),b=g?.find(x=>x.row.kind==='dispatch-return');if(!r||!b||!b.row.admitted||b.row.threw||key(b.row.normalizedRequest)!==key(c.row.request)||r.row.start.scene!==m.scene||c.row.end.epoch!==r.row.start.epoch||!(r.row.recordSequence<b.row.recordSequence&&b.row.recordSequence<c.row.recordSequence)||c.row.result.durationSeconds>c.row.end.at-r.row.start.at+1e-8)continue;
   const before=d.goalSnapshots.find(x=>x.actor===m.peer&&x.t===r.t&&x.phase==='decision'&&key(x.action)===key(c.row.request)),after=d.goalSnapshots.find(x=>x.actor===m.peer&&x.phase==='completion'&&x.receipt?.eventId===c.row.eventId);
   if(!before||!after||key(after.receipt.result)!==key(c.row.result))continue;
   const acquire=m.kind==='positive-loose-to-peer-presentation'&&c.row.request.type==='grasp'&&c.row.result.code==='object_held'&&c.row.result.materialId===m.target&&!before.inventory.includes(m.target)&&after.inventory.includes(m.target);
   const release=m.kind==='positive-peer-presentation-to-loose'&&c.row.request.type==='release'&&c.row.result.code==='object_released'&&before.inventory.includes(m.target)&&!after.inventory.includes(m.target);
   if(acquire||release)qualifying.push({action:c.row.request.type,code:c.row.result.code,event:c.row.eventId,paid:c.row.result.durationSeconds,token:c.row.token,before:before.inventory,after:after.inventory});
  }
  reports.push({...m,observer:actor.scope.actor,actualPaidWitness:qualifying.length===1?qualifying[0]:null,qualifying:qualifying.length,otherMatchingPaidReceipts:rs.length});
 }
 const metrics={looseToPeer:reports.filter(x=>x.kind==='positive-loose-to-peer-presentation').length,looseToPeerPaid:reports.filter(x=>x.kind==='positive-loose-to-peer-presentation'&&x.actualPaidWitness).length,looseToPeerBeforeOwnPaid:reports.filter(x=>x.kind==='positive-loose-to-peer-presentation'&&x.actualPaidWitness&&!x.observerOwnEarlier).length,peerToLoose:reports.filter(x=>x.kind==='positive-peer-presentation-to-loose').length,peerToLoosePaid:reports.filter(x=>x.kind==='positive-peer-presentation-to-loose'&&x.actualPaidWitness).length};
 lives.push({seed:p.seed,rawSha256:p.rawSha256,metrics,reports});console.log(JSON.stringify({seed:p.seed,metrics}));
}
fs.writeFileSync(out,zlib.gzipSync(JSON.stringify({lives}),{level:9}));
