import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';import {observedSampleInquiry} from './observed-sample-inquiry.mjs';
const inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++};
const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),counts={},eligible=[],bodies=new Map(d.menuBodies.map(x=>[x.actor+':'+x.t,x]));
 const seen=new Map(),witnesses=[];
 function note(actor,epoch,scene,t,o){const k=cue(o);if(!o?.id||!k)return;const id=JSON.stringify([actor,epoch,scene,o.id]);if(!seen.has(id))seen.set(id,[]);seen.get(id).push({t,cue:k});}
 for(const m of d.menus)for(const o of m.view.objects)note(m.view.actor,m.view.epoch,m.view.scene,m.t,o);
 for(const c of d.contacts){
  for(const o of c.start.objects)note(c.actorId,c.start.epoch,c.start.scene,c.t,o);
  const p=classifyTypedOutcome(c.actorId,c);
  if(p.ok){note(c.actorId,c.end.epoch,c.end.scene,c.endTick,p.evidence.sourceAfter);note(c.actorId,c.end.epoch,c.end.scene,c.endTick,p.evidence.successor);}
 }
 for(const xs of seen.values())xs.sort((a,b)=>a.t-b.t);
 const samples=[];
 for(const x of d.rows.filter(x=>x.row.kind==='request'&&x.row.request?.type==='sample')){
  const r=x.row,scope={actor:x.actorId,session:r.token.session,epoch:r.token.epoch,scene:r.start.scene},target=r.request.targetId;
  const old=seen.get(JSON.stringify([scope.actor,scope.epoch,scope.scene,target]))?.findLast(o=>o.t<=x.t);
  samples.push({...scope,t:x.t,target,cue:old?.cue??null});
 }
 for(const w of d.expressionWitnesses){
  const frame=d.frames.findLast(f=>f.actor===w.actor&&f.t<=w.t),token=d.rows.findLast(x=>x.actorId===w.actor&&x.t<=w.t)?.row.token;
  if(!frame||!token||token.epoch!==frame.epoch)continue;
  witnesses.push({actor:w.actor,session:token.session,epoch:token.epoch,scene:frame.scene,peer:w.peer,sourceTarget:w.sourceTarget,sourceCue:w.sourceCue,t:w.t,at:w.at,provenance:'visible-peer-sample'});
 }
 for(const m of d.menus){
  const actor=m.view.actor,t=m.t,epoch=m.view.epoch,scene=m.view.scene;
  const prior=witnesses.filter(x=>x.actor===actor&&x.epoch===epoch&&x.scene===scene&&x.t<t&&t-x.t<=3600);
  if(!prior.length)continue;
  const body=bodies.get(actor+':'+t),token=d.rows.findLast(x=>x.actorId===actor&&x.t<=t)?.row.token;
  if(!body||!token||token.epoch!==epoch||!m.actualMatch||m.need!=='understanding')continue;
  const scope={actor,session:token.session,epoch,scene};
  const own=d.contacts.filter(c=>c.actorId===actor&&c.endTick<t).map(c=>attest(actor,c)).filter(x=>x&&x.session===token.session&&x.epoch===epoch&&x.scene===scene);
  const chains=d.chainReceipts.filter(x=>x.t<t&&x.record.actor===actor&&x.record.session===token.session&&x.record.epoch===epoch&&x.record.scene===scene).map(x=>x.record);
  const ownSamples=samples.filter(x=>x.actor===actor&&x.session===token.session&&x.epoch===epoch&&x.scene===scene&&x.t<t);
  const existing=[...d.proposals,...d.agencyOffers,...d.capacityOffers,...d.preparedOffers].some(x=>x.actor===actor&&x.t===t);
  const entry={...m,body:body.body,lifecycle:body.lifecycle};
  const p=observedSampleInquiry(scope,entry,prior,chains,ownSamples,own,existing);
  eq(p.authority,false);inc(counts,p.reason);
  if(p.reason==='eligible')eligible.push({t,actor,scope,entry,prior,chains,ownSamples,own,proposal:p});
 }
 out.push({seed:d.site.ecologySeed,arm:d.socialArm,counts,visibleWitnesses:witnesses.length,unknownOwnSampleCues:samples.filter(x=>x.cue===null).length,eligible});console.log(JSON.stringify({seed:d.site.ecologySeed,arm:d.socialArm,counts,visibleWitnesses:witnesses.length,unknownOwnSampleCues:samples.filter(x=>x.cue===null).length,eligible:eligible.length}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
