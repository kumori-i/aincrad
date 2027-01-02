import a from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {createNativeMotorFeasibility} from './native-motor-feasibility-port.mjs';import {createOwnMotorFeasibility} from './own-motor-feasibility.mjs';import {nativePrerequisiteChoice} from './native-prerequisite-choice.mjs';
const d=JSON.parse(readFileSync(process.argv[2]));let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++},key=x=>JSON.stringify(x),scope=(a,t,s)=>({actor:a,session:t.session,epoch:t.epoch,scene:s});
const rows=new Map(),pay=new Map(d.accessPayments.map(x=>[x.actor+'|'+x.payment.epoch+'|'+x.payment.event,x.payment]));
for(const {actorId,row} of d.rows){if(!row.token)continue;const k=key(row.token);if(!rows.has(k))rows.set(k,{});rows.get(k)[row.kind]=row;}
const ports=new Map(),port=s=>{const k=key(s);if(!ports.has(k))ports.set(k,createNativeMotorFeasibility(s));return ports.get(k);};
const sequence=[...d.accessOffers.map((x,i)=>({kind:'offer',t:x.t,i,x})),...d.motorReceipts.map((x,i)=>({kind:'receipt',t:x.t,i,x}))].sort((a,b)=>a.t-b.t||(a.kind===b.kind?a.i-b.i:a.kind==='offer'?-1:1));
const verified=[],offerProofs=[],eligible=[],plans=[],receiptProofs=[];let used=false;
for(const e of sequence){
 const {x}=e;
 if(e.kind==='offer'){
  const q=x.query,s={actor:q.actor,session:q.session,epoch:q.epoch,scene:q.scene},m=port(s),forecasts=q.options.map(o=>o.initialMotor?m.read(o.initialMotor):null),live=d.motorOffers.find(o=>o.t===x.t&&o.actor===x.actor);ok(live);eq(forecasts,live.estimates,'online prior-only forecasts');
  if(d.motorArm){
   const choice=nativePrerequisiteChoice(q,forecasts);eq(choice,live.motorChoice);eq(choice,x.motorChoice);
   const gate=choice.reason==='eligible-prerequisite-inquiry',prospective=gate&&!used&&d.motorArm!=='shadow';eq(x.motorProspective,prospective);eq(live.motorProspective,prospective);
   let selected=0;
   if(prospective&&d.motorArm==='active')selected=choice.index;
   if(prospective&&d.motorArm==='memory-withheld'){
    const blank=createOwnMotorFeasibility(s,()=>null,(_,x)=>x),zs=q.options.map(o=>o.initialMotor?blank.query({...s,authority:false,context:o.initialMotor}):null),z=nativePrerequisiteChoice(q,zs);blank.close();eq(x.motorWithheld,z);eq(z.index,0);
   }
   if(prospective&&d.motorArm==='rank-withheld')eq(x.motorWithheld.reason,'rank-withheld');
   eq(x.selected,selected);eq(live.selected,selected);
   const ds=d.accessDecisions.filter(g=>g.t===x.t&&g.actor===x.actor),sub=d.accessSubstitutions.filter(g=>g.t===x.t&&g.actor===x.actor);eq(ds.length+sub.length,1);
   if(ds.length){eq(ds[0].actual,q.options[selected].action);if(prospective){used=true;eligible.push({actor:x.actor,t:x.t,at:q.at,choice,actual:ds[0].actual,prior:m.inspect(),forecasts,oldDecision:x.result});}}
   if(gate)offerProofs.push({actor:x.actor,t:x.t,at:q.at,choice,prospective,selected,forecasts,query:q,oldDecision:x.result});
  }
 }else{
  const m0=x.motor,t=x.token;ok(t&&rows.get(key(t)));const r=rows.get(key(t)),payment=pay.get(x.actor+'|'+m0.epoch+'|'+m0.event),s=scope(x.actor,t,m0.scene),m=port(s);const z=m.record(r.request,r['dispatch-return'],r.completion,m0,payment),live=d.motorAccepted.find(o=>o.t===x.t&&o.actor===x.actor&&o.event===m0.event);ok(live);eq(z.reason,live.reason);eq(z.retained??null,live.retained);eq(z.unresolved??null,live.unresolved);
  if(z.reason==='received'){verified.push({actor:x.actor,event:m0.event,retained:z.retained,segments:m0.segments.length});}
  else {eq(m0.recovery,true,'nonrecovery should have exact attestation');}
  const gg=d.accessDecisions.find(g=>g.actor===x.actor&&g.query.scene===m0.scene&&g.query.at===m0.startedAt&&key(g.actual)===key(m0.action));if(gg){
   const initial=gg.query.options[gg.selected].initialMotor;ok(initial);eq(initial.target,m0.path[0],'projected and actual first waypoint');eq(initial.start,m0.start);eq(initial.motor,m0.action.type);
   plans.push({actor:x.actor,event:m0.event,at:m0.startedAt,selected:gg.selected,route:m0.path,initial,terminal:m0.result,paid:payment.paidSeconds});
  }
  receiptProofs.push({scope:s,token:t,begin:r.request,dispatch:r['dispatch-return'],completion:r.completion,motor:m0,payment,accepted:live});
 }
}
eq(d.motorOffers.length,d.accessOffers.length);eq(d.motorAccepted.length,d.motorReceipts.length);eq(Object.fromEntries([...ports].map(([k,p])=>[k,p.inspect()])),d.motorHistory,'private developmental state exact');
ok(eligible.length<=1);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
const result={checks,site:d.site.ecologySeed,arm:d.motorArm??'live-shadow',offers:d.motorOffers.length,attested:verified.length,plans,eligible,offerProofs,receiptProofs,verified};
writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,site:result.site,arm:result.arm,offers:result.offers,attested:result.attested,projectedActualPlans:plans.length,gates:eligible.map(g=>({actor:g.actor,at:g.at,selected:g.actual,old:g.oldDecision.reason,shared:g.choice.sharedPlans.length}))}));
