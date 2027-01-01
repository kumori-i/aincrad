// Read-only counterfactual evidence retention, not a behavior replay.
// Compare the actual bounded actor-private physical evidence at every
// native admission rank to all earlier independently attested own
// physical contacts in that same continuing scope. Admission memory
// and the current native menu are unchanged. Older contradiction can
// teach caution or become obsolete; full history is not automatically
// better and no unrestricted memory is activated.
import fs from 'node:fs';import a from 'node:assert/strict';import {createNativeAdmission,attestAdmission} from './native-admission-port.mjs';import {attest} from './native-prediction-port.mjs';import {jointAdmissionEffect} from './joint-admission-effect.mjs';
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},key=JSON.stringify,same=(x,y)=>key(x)===key(y);
const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const menus=new Map(d.menus.map(x=>[key([x.view.actor,x.t]),x])),body=new Map(d.menuBodies.map(x=>[key([x.actor,x.t]),x])),reqs=new Map(),rows=new Map(),contacts=new Map();
 for(const r of d.rows){const k=key([r.actorId,r.row.token]);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(r.row);if(r.row.kind==='request')reqs.set(key([r.actorId,r.t]),r.row);}
 const own=[];
 for(const c of d.contacts){const r=attest(c.actorId,c);if(r){contacts.set(key([r.actor,r.session,r.epoch,r.event]),c);own.push({t:c.endTick,r});}}
 const records=[],counts={},inc=k=>counts[k]=(counts[k]??0)+1;
 for(const p of d.proposals.filter(x=>x.proposal.kind==='admission-reuse')){
  const s={...p.scope,scene:p.scene},m=menus.get(key([p.actor,p.t])),b=body.get(key([p.actor,p.t]));ok(m&&b);
  const model=createNativeAdmission(s);
  for(const r of d.admissionAccepted.filter(r=>r.actor===s.actor&&r.session===s.session&&r.epoch===s.epoch&&r.scene===s.scene&&r.t<p.t)){
   const {t,...record}=r,m=menus.get(key([r.actor,t])),b=body.get(key([r.actor,t])),req=reqs.get(key([r.actor,t]));ok(m&&b&&req);const e={...m,body:b.body,lifecycle:b.lifecycle},rr=rows.get(key([r.actor,req.token]));eq(attestAdmission(s,e,rr),record);eq(model.receive(e,rr),record);
  }
  const e={...m,trace:{...m.trace,selected:0},body:b.body,lifecycle:b.lifecycle},hist=d.decisions.filter(r=>r.actor===p.actor&&r.epoch===p.epoch&&r.t<p.t);
  const full=own.filter(x=>x.t<p.t&&x.r.actor===s.actor&&x.r.session===s.session&&x.r.epoch===s.epoch&&x.r.scene===s.scene).map(x=>x.r).sort((a,b)=>a.sequence-b.sequence);
  const attestPrior=(_,r)=>{const c=contacts.get(key([r.actor,r.session,r.epoch,r.event]));return c&&c.endTick<p.t?attest(r.actor,c):null;};
  const retained=p.priorOutcomes;for(const r of retained.filter(x=>x.actor===s.actor&&x.session===s.session&&x.epoch===s.epoch&&x.scene===s.scene&&x.at<p.at))ok(full.some(x=>same(x,r)));
  const x=jointAdmissionEffect(e,s,model,hist,retained,attestPrior),y=jointAdmissionEffect(e,s,model,hist,full,attestPrior);
  const gate=d.jointChoices?.find(g=>g.t===p.t&&g.actor===p.actor);if(gate)eq(x,gate.z);
  const type=x.reason==='eligible'&&y.reason==='eligible'?(same(x.choice.action,y.choice.action)?'same-supported-choice':'different-supported-choice'):x.reason==='eligible'?'retained-only-supported':y.reason==='eligible'?'full-history-only-supported':'both-abstain';
  inc(type);const missing=full.filter(r=>!retained.some(x=>same(x,r)));
  records.push({actor:p.actor,t:p.t,at:p.at,retainedCount:retained.length,fullCount:full.length,omittedOwnRecords:missing.length,retainedReason:x.reason,fullReason:y.reason,comparison:type,retainedChoice:x.reason==='eligible'?x.choice.action:null,fullChoice:y.reason==='eligible'?y.choice.action:null});
 }
 out.push({seed:d.site.ecologySeed,arm:d.jointArm??'calibration',seconds:d.seconds,counts,records,maxFull:Math.max(0,...records.map(r=>r.fullCount)),maxRetained:Math.max(0,...records.map(r=>r.retainedCount))});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({records,...r})=>r)}));
