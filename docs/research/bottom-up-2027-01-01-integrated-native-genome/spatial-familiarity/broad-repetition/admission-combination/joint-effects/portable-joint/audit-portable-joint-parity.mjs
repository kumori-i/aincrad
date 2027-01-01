// Read-only replay of actual admission-ranked native menus, recomputing
// both the initially calibrated adapter and the extracted portable core
// from identical earlier individual evidence.
import fs from 'node:fs';import a from 'node:assert/strict';import {createNativeAdmission,attestAdmission} from './native-admission-port.mjs';import {attest} from './native-prediction-port.mjs';import {jointAdmissionEffect} from './joint-admission-effect.mjs';import {jointAdmissionEffectPortable} from './joint-admission-effect-portable.mjs';
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},key=JSON.stringify,same=(x,y)=>key(x)===key(y);
const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const menus=new Map(d.menus.map(x=>[key([x.view.actor,x.t]),x])),body=new Map(d.menuBodies.map(x=>[key([x.actor,x.t]),x])),reqs=new Map(),rows=new Map(),contacts=new Map();
 for(const r of d.rows){const k=key([r.actorId,r.row.token]);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(r.row);if(r.row.kind==='request')reqs.set(key([r.actorId,r.t]),r.row);}
 for(const c of d.contacts)contacts.set(key([c.actorId,c.completion.token.session,c.completion.token.epoch,c.completion.eventId]),c);
 const evaluated=[],reasons={};
 for(const p of d.proposals.filter(x=>x.proposal.kind==='admission-reuse')){
  const s={...p.scope,scene:p.scene},m=menus.get(key([p.actor,p.t])),b=body.get(key([p.actor,p.t]));ok(m&&b);
  const model=createNativeAdmission(s);
  for(const r of d.admissionAccepted.filter(r=>r.actor===s.actor&&r.session===s.session&&r.epoch===s.epoch&&r.scene===s.scene&&r.t<p.t)){
   const {t,...record}=r,m=menus.get(key([r.actor,t])),b=body.get(key([r.actor,t])),req=reqs.get(key([r.actor,t]));ok(m&&b&&req);const e={...m,body:b.body,lifecycle:b.lifecycle},rr=rows.get(key([r.actor,req.token]));eq(attestAdmission(s,e,rr),record);eq(model.receive(e,rr),record);
  }
  const e={...m,trace:{...m.trace,selected:0},body:b.body,lifecycle:b.lifecycle},hist=d.decisions.filter(r=>r.actor===p.actor&&r.epoch===p.epoch&&r.t<p.t);
  const attestPrior=(_,r)=>{const c=contacts.get(key([r.actor,r.session,r.epoch,r.event]));return c&&c.endTick<p.t?attest(r.actor,c):null;};
  const x=jointAdmissionEffect(e,s,model,hist,p.priorOutcomes,attestPrior),y=jointAdmissionEffectPortable(e,s,model,hist,p.priorOutcomes,attestPrior);eq(x,y);
  const gate=d.jointChoices?.find(g=>g.t===p.t&&g.actor===p.actor);if(gate){eq(x,gate.z);eq(y,gate.z);}
  reasons[x.reason]=(reasons[x.reason]??0)+1;evaluated.push({actor:p.actor,t:p.t,at:p.at,actual:p.actual,candidate:x.reason==='eligible'?x.choice.action:null,reason:x.reason,actualJointGate:!!gate,activate:gate?.activate??(p.proposal.joint?true:null)});
 }
 out.push({seed:d.site.ecologySeed,arm:d.jointArm??'calibration',seconds:d.seconds,evaluated:evaluated.length,reasons,records:evaluated});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({records,...r})=>r)}));
