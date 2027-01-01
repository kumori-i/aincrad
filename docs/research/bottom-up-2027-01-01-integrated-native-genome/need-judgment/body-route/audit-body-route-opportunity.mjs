import fs from 'node:fs';import a from 'node:assert/strict';import {createBodyChainMemory} from './body-chain-memory.mjs';import {bodyRouteOpportunity} from './body-route-opportunity.mjs';
const key=JSON.stringify,inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),counts={},offers=[];a.equal(d.proofDiagnostics.length,0);a.equal(d.ecologyValidation.accepted,true);
 const body=new Map(d.menuBodies.map(b=>[key([b.actor,b.t]),b])),scopeFor=new Map(d.rows.filter(r=>r.row.kind==='request').map(r=>[key([r.actorId,r.t]),r.row.token]));
 for(const m of d.menus){
  const actor=m.view.actor,b=body.get(key([actor,m.t])),tok=scopeFor.get(key([actor,m.t]));if(!b||!tok||tok.epoch!==m.view.epoch)continue;
  const scope={actor,session:tok.session,epoch:tok.epoch,scene:m.view.scene};
  // Retain the same per-individual bounded learning memory used by
  // existing bodily associations; no future experience enters a query.
  const earlier=d.chainReceipts.filter(r=>r.t<m.t&&r.record.actor===actor&&r.record.session===tok.session&&r.record.epoch===tok.epoch).map(r=>r.record);
  const memory=createBodyChainMemory(actor,tok.session,tok.epoch,(_,r)=>r);
  for(const r of earlier)a.deepEqual(memory.receive(r),r);
  const z=bodyRouteOpportunity(scope,{...m,body:b.body,lifecycle:b.lifecycle},memory,earlier,d.decisions);
  a.equal(z.authority,false);checks++;inc(counts,z.reason);
  if(z.reason==='eligible'){
   for(const p of z.paths)for(const q of p.support)for(const r of q.supports){const x=earlier.find(x=>x.recognitionEvent===r.recognitionEvent&&x.recognizedAt===r.recognizedAt&&x.sourceTarget===r.sourceTarget);a.ok(x&&x.sourceTarget!==z.target);a.ok(d.authenticBodyFeedback.some(y=>y.actor===actor&&y.epoch===scope.epoch&&y.authentic&&y.t<m.t&&y.feedback.id===x.feedbackId&&y.feedback.ingestionId===x.ingestionId&&y.feedback.actionId===x.secondEvent));checks+=2;}
   offers.push({scope,t:m.t,at:m.at,body:b.body,z,actual:m.actual,otherExperimentalRank:d.proposals.some(y=>y.actor===actor&&y.t===m.t)});
  }
 }
 out.push({seed:d.site.ecologySeed,arm:d.needArm,counts,offers});console.log(JSON.stringify({seed:d.site.ecologySeed,arm:d.needArm,counts,offers:offers.length}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
