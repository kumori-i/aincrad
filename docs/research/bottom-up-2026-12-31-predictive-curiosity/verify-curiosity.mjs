import fs from 'node:fs';
import a from 'node:assert/strict';
import {createGeneralSpecificPredictor} from './general-specific.mjs';
import {outcomes,attest,fromStart} from './native-prediction-port.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
const read=f=>JSON.parse(fs.readFileSync(f)),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const norm=j=>{const ids=j.final.map(x=>x.discovery.changeMemory.worldId);a(ids.every(x=>/^[a-f0-9-]{36}$/.test(x)&&x===ids[0]));for(const x of j.final)delete x.discovery.changeMemory.worldId;return j;};
const core=({gate,...j})=>j;
const audit=read('audit-compact.json'),out=[];
function effect(c){return c?classifyTypedOutcome(c.actorId,c):{ok:false,reason:'no-completed-contact'};}
function totals(j){const s={};for(const c of j.contacts){const x=effect(c);if(x.ok)s[x.effect]=(s[x.effect]??0)+1;}return s;}
for(const row of audit.runs.filter(r=>r.dir==='native-prediction-fresh'&&r.offers.length)){
 const i=row.i,expected=row.offers[0],active=norm(read('causal-active-'+i+'.json')),shadow=norm(read('causal-shadow-'+i+'.json')),withheld=norm(read('causal-withheld-'+i+'.json')),old=norm(read('../native-prediction-fresh/shadow-'+i+'.json'));
 a.deepEqual(core(shadow),core(withheld),'controls');
 for(const k of Object.keys(old))if(k!=='gate')a.deepEqual(k==='decisions'?shadow[k].map(({epoch,...r})=>r):shadow[k],old[k],'native '+i+' '+k);
 const g=active.gate,h=shadow.gate,w=withheld.gate;a(g&&h&&w);
 const {actual,need,selected,actualMatch,...g0}=g;
 for(const z of [h,w]){const {actual,need,selected,actualMatch,...p}=z;a.deepEqual(p,g0);a(actualMatch);a.equal(need,'understanding');}
 a(actualMatch);a.equal(need,'understanding');
 a.equal(g.entry.t,expected.t);a.equal(g.entry.view.actor,expected.actor);a.equal(g.proposal.index,expected.index);a.equal(g.proposal.gap,expected.gap);a.deepEqual(g.proposal.query,expected.query);a.deepEqual(g.proposal.conflict,expected.conflict);a.deepEqual(g.actual,expected.choice.action);a.deepEqual(h.actual,expected.base.action);
 const T=g.entry.t,actor=g.entry.view.actor,target=g.actual.targetId;
 for(const k of ['rows','menus','decisions','frames','accepted'])a.deepEqual(active[k].filter(x=>x.t<T),shadow[k].filter(x=>x.t<T),'prefix '+i+' '+k);
 a.deepEqual(active.contacts.filter(x=>x.endTick<T),shadow.contacts.filter(x=>x.endTick<T));
 const contact=(j,action)=>j.contacts.find(c=>c.t===T&&c.actorId===actor&&same(c.request,action));
 const ac=contact(active,g.actual),sc=contact(shadow,h.actual),wc=contact(withheld,w.actual),A=effect(ac),S=effect(sc),W=effect(wc);
 a.deepEqual(S,W);
 const acProof=ac&&attest(actor,ac);
 let endpoint={reason:'first-contact-unknown'};
 if(acProof){
  const future=active.contacts.filter(c=>c.actorId===actor&&c.t>ac.endTick&&c.request.targetId!==target&&c.request.type===g.actual.type).sort((a,b)=>a.t-b.t);
  endpoint={reason:'no-later-untouched-same-cue-certified-contact'};
  for(const c of future){
   const q=fromStart({actorId:c.actorId,begin:c.begin,dispatch:c.dispatch,request:c.request,start:c.start}),p=attest(actor,c);
   if(!q||!p||q.cue!==acProof.cue||q.scene!==acProof.scene||q.session!==acProof.session||q.epoch!==acProof.epoch)continue;
   if(active.decisions.some(d=>d.actor===actor&&d.epoch===q.epoch&&d.t<c.t&&d.action?.type===q.motor&&d.action.targetId===q.target))continue;
   const full=createGeneralSpecificPredictor(actor,q.session,q.epoch,outcomes,attest),masked=createGeneralSpecificPredictor(actor,q.session,q.epoch,outcomes,attest);
   for(const prior of active.contacts.filter(x=>x.actorId===actor&&x.endTick<c.t).sort((a,b)=>a.endTick-b.endTick)){
    full.receive(prior);if(prior!==ac)masked.receive(prior);
   }
   const f=full.predict(q),m=masked.predict(q);
   const index=outcomes.indexOf(p.effect),lossFull=-Math.log(f.hierarchical.probabilities[index]),lossMasked=-Math.log(m.hierarchical.probabilities[index]);
   endpoint={reason:'scored',t:c.t,target:q.target,at:q.at,effect:p.effect,full:f.hierarchical,masked:m.hierarchical,lossFull,lossMasked,improvement:lossMasked-lossFull,interventionEvent:acProof.event,retained:full.inspect().some(r=>r.event===acProof.event),samePath:true};break;
  }
 }
 out.push({i,t:T,actor,target,base:h.actual,selected:g.actual,divergence:g.proposal.conflict.divergence,choiceGap:g.proposal.gap,active:A.ok?A.effect:A.reason,shadow:S.ok?S.effect:S.reason,withheld:W.ok?W.effect:W.reason,activeReceipt:ac?.completion.result??null,shadowReceipt:sc?.completion.result??null,endpoint,totals:{active:totals(active),shadow:totals(shadow),withheld:totals(withheld)},proofErrors:[active,shadow,withheld].map(j=>j.proofDiagnostics.length)});
}
const result={auditedSites:audit.sites,gateSites:audit.gateSites,gateCount:audit.gates,causalCohortSites:6,causalGateSites:out.length,firstCertified:out.filter(x=>outcomes.includes(x.active)).length,endpointScored:out.filter(x=>x.endpoint.reason==='scored').length,improved:out.filter(x=>x.endpoint.improvement>1e-12).length,worsened:out.filter(x=>x.endpoint.improvement< -1e-12).length,tied:out.filter(x=>x.endpoint.reason==='scored'&&Math.abs(x.endpoint.improvement)<=1e-12).length,out};
fs.writeFileSync('causal-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
