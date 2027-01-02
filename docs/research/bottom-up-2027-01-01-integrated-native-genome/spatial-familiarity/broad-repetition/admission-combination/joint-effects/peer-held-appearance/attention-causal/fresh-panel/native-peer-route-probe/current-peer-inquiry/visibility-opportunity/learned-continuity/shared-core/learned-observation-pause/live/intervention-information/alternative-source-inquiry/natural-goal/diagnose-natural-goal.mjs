// Prospective specification: on an ordinary chosen acquisition, recognize
// a possible outcome before dispatch. Do not change that acquisition.
// If it completes, see whether existing optional continuation was offered.
// This offline analysis never grants action authority.
import fs from 'node:fs';import a from 'node:assert/strict';import {tentativeBodyTransfer} from './tentative-body-transfer.mjs';import {formTentativeTransferGoal,queryTentativeTransferGoal} from './tentative-transfer-goal.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {bodyAllows,cue,distance} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),match=(s,r)=>r&&['actor','session','epoch','scene'].every(k=>s[k]===r[k]),inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const ok=(x,k)=>{a.ok(x,k);checks++},eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++};const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const counters={},offers=[],chains=d.chainReceipts.map(x=>x.record),bodies=new Map(d.menuBodies.map(x=>[JSON.stringify([x.actor,x.t]),x]));
 for(const m of d.menus){
  const v=m.view,actor=v.actor,b=bodies.get(JSON.stringify([actor,m.t]));ok(b);
  if(m.need!=='understanding'||!m.actualMatch||m.trace.selected!==0||m.trace.sequence===0||m.trace.freeHand===0||!bodyAllows(b.body,b.lifecycle)){inc(counters,'body-priority-or-protected');continue;}
  const action=m.actual;if(!['grasp','pull'].includes(action.type)){inc(counters,'ordinary-not-acquisition');continue;}
  const needs=relevantNeeds(b.body).filter(x=>['hunger','energy'].includes(x));if(!needs.length){inc(counters,'no-relevant-need');continue;}
  const c=d.contacts.find(x=>x.t===m.t&&x.actorId===actor&&same(x.request,action));if(!c){inc(counters,'no-paid-contact');continue;}
  const sc={actor,session:c.completion.token.session,epoch:v.epoch,scene:v.scene},source=v.objects.find(x=>x.id===action.targetId&&x.scene===v.scene&&x.count>0&&cue(x)&&distance(x.position,v.position)<=80);
  if(!source||v.inventory.includes(source.id)){inc(counters,'no-unknown-local-source');continue;}
  const prior=chains.filter(r=>match(sc,r)&&r.recognizedAt<m.at).slice(-64),z=tentativeBodyTransfer(prior,{...sc,at:m.at,sourceTarget:source.id,sourceCue:cue(source),secondMotor:'sample',needs,acquireMotors:[action.type]});
  if(!z.supportedMotors.includes(action.type)){inc(counters,'no-prior-private-hypothesis');continue;}
  inc(counters,'ordinary-prerequisite-supported-before-dispatch');
  const typed=classifyTypedOutcome(actor,c);if(!typed.ok||!['custody-acquired','material-detached'].includes(typed.effect)){inc(counters,'no-certified-positive-prerequisite');continue;}
  const output=typed.effect==='custody-acquired'?typed.evidence.sourceAfter:typed.evidence.successor;
  if(!output||!c.end.inventory.includes(output.id)||!cue(output)){inc(counters,'not-current-held-output');continue;}
  const proposal={...sc,tick:m.t,at:m.at,source:source.id,sourceCue:cue(source),firstMotor:action.type,secondMotor:'sample',needs};
  const receipt={...sc,endTick:c.endTick,startedAt:typed.clock.startedAt,at:typed.clock.endedAt,event:typed.eventId,paid:typed.clock.paidSeconds,verified:true,source:source.id,sourceCue:cue(source),motor:action.type,output:output.id,outputCue:cue(output),outputHeld:true};
  const goal=formTentativeTransferGoal(sc,proposal,receipt,prior);if(!goal){inc(counters,'no-authenticated-goal');continue;}inc(counters,'actual-tentative-goal-formation');
  const future=d.menus.filter(x=>x.view.actor===actor&&x.t>c.endTick&&x.at<=receipt.at+60&&x.view.epoch===sc.epoch&&x.view.scene===sc.scene);
  let gate=null;
  for(const n of future){
   const current=bodies.get(JSON.stringify([actor,n.t])),o=n.view.objects.find(x=>x.id===output.id);
   if(!current||!o)continue;
   const earlier=chains.filter(r=>match(sc,r)&&r.recognizedAt<n.at).slice(-64),q=queryTentativeTransferGoal(sc,goal,{...sc,at:n.at,tick:n.t,output:output.id,outputCue:cue(o),outputHeld:n.view.inventory.includes(output.id),protected:n.need!=='understanding'||!n.actualMatch||n.trace.sequence===0||n.trace.freeHand===0||n.trace.selected!==0||!bodyAllows(current.body,current.lifecycle),needs:relevantNeeds(current.body).filter(x=>['hunger','energy'].includes(x))},earlier,d.decisions);
   if(q.reason!=='tentative-continuation-supported'){inc(counters,'query-'+q.reason);if(['intervening-own-target-action','purpose-or-state-changed'].includes(q.reason)&&!n.view.inventory.includes(output.id))break;continue;}
   const base=n.trace.choices[0];
   if(base.action.type===q.motor&&base.action.targetId===q.target){inc(counters,'ordinary-already-supports-goal');gate={kind:'ordinary-completes-hypothesis',t:n.t,at:n.at,actual:n.actual,query:q};break;}
   if(!['inspect_object','strike','pull','grasp'].includes(base.action.type)||base.action.targetId!==q.target){inc(counters,'ordinary-other-goal');continue;}
   if(n.records.some(r=>match(sc,r)&&r.at<n.at&&r.target===base.action.targetId&&r.kind==='change'&&r.verb===base.action.type)){inc(counters,'preserve-proven-base');continue;}
   const idx=n.trace.choices.findIndex((x,i)=>i>0&&i!==n.trace.sequence&&i!==n.trace.freeHand&&x.action.type===q.motor&&x.action.targetId===q.target&&base.score-x.score>0&&base.score-x.score<1.5);
   if(idx<0){inc(counters,'no-near-tie');continue;}
   inc(counters,'actual-near-tie-continuation-opportunity');gate={kind:'candidate-existing-optional-continuation',t:n.t,at:n.at,base,choice:n.trace.choices[idx],gap:base.score-n.trace.choices[idx].score,query:q,body:current.body};break;
  }
  offers.push({proposal,receipt,goal,gate});
 }
 out.push({seed:d.site.ecologySeed,seconds:d.plannedSeconds,counters,offers});
}
const result={checks,authority:false,analysisOnly:true,method:'ordinary choice and paid prerequisite, prospective private hypothesis, actual later eligible menu',out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,counters:x.counters,gates:x.offers.map(o=>o.gate&&{kind:o.gate.kind,t:o.gate.t,at:o.gate.at,gap:o.gate.gap,actor:o.goal.actor})}))}));
