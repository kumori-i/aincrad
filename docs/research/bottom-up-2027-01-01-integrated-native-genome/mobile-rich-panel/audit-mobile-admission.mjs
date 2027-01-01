import fs from 'node:fs';import a from 'node:assert/strict';import {createAdmissionMemory} from './admission-memory.mjs';import {attestAdmission} from './native-admission-port.mjs';import {mobileAdmissionOpportunity} from './mobile-admission-opportunity.mjs';
const key=JSON.stringify,inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;
const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),counts={},offers=[],verified=[],slots=new Map(),byToken=new Map(),indexedMenus=new Map(),body=new Map(),scopeFor=new Map();
 a.equal(d.proofDiagnostics.length,0);a.equal(d.ecologyValidation.accepted,true);
 for(const x of d.rows){const k=key(x.row.token);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(x.row);if(x.row.kind==='request')scopeFor.set(key([x.actorId,x.t]),x.row.token);}
 for(const m of d.menus)indexedMenus.set(key([m.view.actor,m.t]),m);
 for(const x of d.menuBodies)body.set(key([x.actor,x.t]),x);
 // Re-attest the actual admission witness, not a private failure reason.
 for(const r of d.admissionAccepted){const k=key([r.actor,r.t]),m=indexedMenus.get(k),b=body.get(k),tok=scopeFor.get(k);if(!m||!b||!tok){inc(counts,'missing-receipt');continue;}
  const s={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene},z=attestAdmission(s,{...m,body:b.body,lifecycle:b.lifecycle},byToken.get(key(tok))??[]);
  a.deepEqual(z,Object.fromEntries(Object.entries(r).filter(([k])=>k!=='t')));checks++;verified.push(r);
 }
 const events=[...d.menus.map(x=>({t:x.t,type:'menu',x})),...verified.map(x=>({t:x.t,type:'receipt',x}))].sort((a,b)=>a.t-b.t||(a.type==='menu'?-1:1));
 for(const {t,type,x} of events){
  const actor=type==='menu'?x.view.actor:x.actor,tok=scopeFor.get(key([actor,t])),scene=type==='menu'?x.view.scene:x.scene,epoch=type==='menu'?x.view.epoch:x.epoch;
  if(!tok||tok.epoch!==epoch)continue;const s={actor,session:tok.session,epoch,scene},k=key(s);
  if(!slots.has(k)){let permit=null;const mdl=createAdmissionMemory(s,(actor,e)=>actor===s.actor&&e===permit?e:null);slots.set(k,{mdl,receive(r){permit=r;try{return mdl.receive(r)}finally{permit=null}}});}
  const slot=slots.get(k);
  if(type==='receipt'){const r=Object.fromEntries(Object.entries(x).filter(([k])=>k!=='t'));a.deepEqual(slot.receive(r),r);checks++;if(['moving','still with slow breathing'].includes(r.motion))inc(counts,'verified-mobile-'+r.effect);continue;}
  const b=body.get(key([actor,t]));if(!b)continue;
  const q={...x,body:b.body,lifecycle:b.lifecycle},r=mobileAdmissionOpportunity(q,s,slot.mdl,d.decisions);
  a.equal(r.authority,false);checks++;inc(counts,r.reason);
  if(r.reason==='eligible'){const earlier=verified.filter(y=>y.actor===actor&&y.session===s.session&&y.epoch===epoch&&y.scene===scene&&y.t<t);a.ok(r.baseAdmission.evidence.every(z=>earlier.some(v=>v.sequence===z.sequence)));a.ok(new Set(r.baseAdmission.evidence.filter(z=>z.effect==='no-work-refused').map(z=>z.target)).size>=2);checks+=2;offers.push({t,s,at:x.at,r,body:b.body});}
 }
 out.push({seed:d.site.ecologySeed,arm:d.needArm,counts,verified:verified.length,offers});console.log(JSON.stringify({seed:d.site.ecologySeed,arm:d.needArm,counts,offers:offers.length}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
