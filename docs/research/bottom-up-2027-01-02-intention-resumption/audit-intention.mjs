// Independent replay from native rows and sensory/own receipt evidence.
// Native live logged results are compared, not a proof source.
import a from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';
import {createPrivateOpportunityIntention} from './host/private-opportunity-intention.mjs';
import {tentativeObservedCustodyApproach} from '../../../dna/experimental/tentative-observed-custody-approach.mjs';
import {attestPhysicalDelta} from '../bottom-up-2027-01-02-self-social-custody/host/native-custody-relation-port.mjs';
const [out,path]=process.argv.slice(2),d=JSON.parse(zlib.gunzipSync(fs.readFileSync(path))),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),cue=o=>JSON.stringify(['shape','color','texture'].map(k=>o.appearance?.[k])),prefix=(s,x)=>x&&['actor','session','epoch','scene'].every(k=>s[k]===x[k]);
const ledger=new Map();for(const x of d.rows){const k=JSON.stringify(x.row.token);if(!ledger.has(k))ledger.set(k,[]);ledger.get(k).push(x);}
function group(e){
 const [token,event]=JSON.parse(e.receipt),rs=ledger.get(JSON.stringify(token));a.ok(rs);a.equal(token.actor,e.actor);a.equal(token.session,e.session);a.equal(token.epoch,e.epoch);
 const r=rs.find(x=>x.row.kind==='request'),b=rs.find(x=>x.row.kind==='dispatch-return'),c=rs.find(x=>x.row.kind==='completion'&&x.row.eventId===event);
 a.ok(r&&b&&c);a.ok(b.row.admitted&&!b.row.threw&&c.row.link==='exact-active-or-synchronous-request');a.ok(r.row.recordSequence<b.row.recordSequence&&b.row.recordSequence<c.row.recordSequence);a.deepEqual(b.row.normalizedRequest,c.row.request);a.equal(r.row.start.scene,e.scene);a.equal(c.row.end.scene,e.scene);a.equal(c.row.end.epoch,e.epoch);a.equal(c.t,e.t);a.equal(r.t,e.decisionTick);a.equal(r.row.start.at,e.startedAt);a.equal(c.row.end.at,e.at);a.equal(c.row.result.durationSeconds,e.paid);a.ok(c.row.result.ok&&e.paid>0&&e.paid<=e.at-e.startedAt+1e-8);return {r,b,c};
}
function physical(c){
 const e=c.completion,rs=ledger.get(JSON.stringify(e.token)),r=rs.find(x=>x.row.kind==='request'),b=rs.find(x=>x.row.kind==='dispatch-return'),row=rs.find(x=>x.row.kind==='completion'&&x.row.eventId===e.eventId);
 const before=d.goalSnapshots.find(x=>x.t===r.t&&x.actor===c.actorId&&x.phase==='decision'&&same(x.action,e.request)),after=d.goalSnapshots.find(x=>x.t===row.t&&x.actor===c.actorId&&x.phase==='completion'&&same(x.receipt?.token,e.token)&&x.receipt.eventId===e.eventId);
 return attestPhysicalDelta({actor:c.actorId,session:e.token.session,epoch:e.token.epoch,scene:c.end.scene},r,b,row,before,after);
}
const events=d.resumeEvents??[],offers=d.resumeOffers??[],decisions=d.resumeDecisions??[],models=new Map(),counts={},ticks=[],formations=[],carePaid=[],successful=[];
const inc=k=>counts[k]=(counts[k]??0)+1;
const stream=[...events.map((x,i)=>({phase:'event',ordinal:i,t:x.t,x})),...offers.map((x,i)=>({phase:'offer',ordinal:i,t:x.t,x}))].sort((a,b)=>a.t-b.t||(a.phase===b.phase?a.ordinal-b.ordinal:a.phase==='offer'?-1:1));
for(const {phase,x} of stream){
 if(phase==='event'){
  const e=x.e;let m=models.get(x.actor);
  if(x.kind==='arrival'){
   const {r,b,c}=group(e),o=d.custodyApproachDecisions.find(x=>x.actor===e.actor&&x.t===e.decisionTick);a.ok(o&&o.selected>0&&o.exact&&o.actualNeed==='understanding');
   a.deepEqual(tentativeObservedCustodyApproach(o.scope,o.args),o.result);a.deepEqual(o.actual,c.row.request);
   const move=d.moves.find(m=>m.completion?.eventId===c.row.eventId&&same(m.completion.token,c.row.token));a.ok(move&&move.outcome.reason==='reached');
   const v=move.end.objects.find(x=>x.id===e.target&&x.scene===e.scene);a.ok(v&&v.motion==='still'&&cue(v)===e.cue&&dist(v.position,move.end.position)<=80);
   a.equal(c.row.result.code,'ARRIVED');a.ok(c.row.result.distance>0&&dist(v.position,r.row.start.position)-dist(v.position,move.end.position)>20);
   // Every formation's earlier individual grasp episode is tied to an actual
   // independent paid own inventory delta on a different object.
   for(const prior of o.result.ownPaidCustodyExamples){const rec=d.contacts.find(z=>z.actorId===e.actor&&z.completion.eventId===prior.event&&z.end.elapsed===prior.at);a.ok(rec);const p=physical(rec);a.ok(p&&p.delta===1&&p.target===prior.target&&p.paid===prior.paid&&prior.target!==e.target&&rec.endTick<o.t);a.equal(cue(rec.start.objects.find(x=>x.id===prior.target)),prior.cue);}
   const q=o.result.priorObservation,ob=q.observation,model=d.custodyRelationLive.find(v=>prefix(o.scope,{...v.scope,scene:e.scene}));a.ok(model);a.deepEqual(model.queries.find(v=>v.observation.end===ob.end&&v.observation.target===e.target),q);
   const peer=d.rows.find(z=>z.actorId===ob.subject&&z.t>ob.begin&&z.t<=ob.end&&z.row.kind==='completion'&&z.row.request?.targetId===e.target&&z.row.request.type==='release');a.ok(peer&&peer.row.result.ok&&peer.row.result.durationSeconds>0);
   m=createPrivateOpportunityIntention(o.scope,(_s,kind,raw)=>raw.kind===kind?raw:null);models.set(x.actor,m);a.deepEqual(m.form(o,e),x.z);formations.push({actor:e.actor,target:e.target,paid:e.paid,t:e.t,at:e.at,observationEnd:ob.end,priorPhysicalCount:o.result.ownPaidCustodyExamples.length});
  }else if(x.kind==='decision'){
   a.ok(m);const dec=d.decisions.find(z=>z.t===e.t&&z.actor===e.actor&&z.epoch===e.epoch&&z.at===e.at&&same(z.action,e.action));a.ok(dec);a.equal(e.care,['food','rest','water','thermal','safety','survival'].includes(dec.need));a.deepEqual(m.record(e),x.z);
  }else if(x.kind==='care-completion'){
   a.ok(m);const {c}=group(e);a.equal(c.row.request.type,e.action);a.deepEqual(m.care(e),x.z);if(x.z.reason==='care-completed-intention-retained')carePaid.push({actor:e.actor,t:e.t,at:e.at,operation:e.action,paid:e.paid,receipt:e.receipt});
  }else a.fail('unknown event');
  inc(x.z.reason);
 }else{
  const m=models.get(x.actor);a.ok(m);const menu=d.menus.find(z=>z.t===x.t&&z.view.actor===x.actor);a.ok(menu);a.deepEqual(menu.trace.choices,x.args.choices);a.deepEqual(menu.view,x.args.view);a.equal(menu.trace.sequence,x.args.sequence);a.equal(menu.trace.freeHand,x.args.freeHand);
  for(const prior of x.args.earlier){const rec=d.contacts.find(z=>z.actorId===x.actor&&z.completion.eventId===prior.event&&z.end.elapsed===prior.at);a.ok(rec&&rec.endTick<x.t);const p=physical(rec);a.ok(p&&p.delta===1&&p.target===prior.target&&p.paid===prior.paid);}
  a.deepEqual(m.read(x.args),x.result);inc('offer:'+x.result.reason);
  if(x.result.reason==='eligible-resumed-own-opportunity')ticks.push({actor:x.actor,t:x.t,at:x.args.at,target:x.result.intent.target,base:x.result.base,choice:x.result.choice,interruption:x.result.intent.interruption,care:x.result.intent.paidCare,priorCount:x.result.support.length,index:x.result.index});
 }
}
for(const z of decisions){
 a.ok(z.prospective&&z.result.reason==='eligible-resumed-own-opportunity');a.ok(ticks.some(x=>x.t===z.t&&x.actor===z.actor));a.equal(z.need,'understanding');a.deepEqual(z.actual,z.args.choices[z.selected].action);
 const r=d.rows.find(x=>x.actorId===z.actor&&x.t===z.t&&x.row.kind==='request'),rs=ledger.get(JSON.stringify(r.row.token)),b=rs.find(x=>x.row.kind==='dispatch-return'),c=rs.find(x=>x.row.kind==='completion');
 const paid=c?.row.result?.durationSeconds??0,base={actor:z.actor,t:z.t,actual:z.actual,admitted:b?.row.admitted??false,paid,result:c?.row.result??null};
 if(paid>0){a.ok(b.row.admitted&&!b.row.threw&&c.row.link==='exact-active-or-synchronous-request');const rec=d.contacts.find(x=>x.actorId===z.actor&&x.completion.eventId===c.row.eventId&&same(x.completion.token,c.row.token));if(rec){const p=physical(rec);base.ownPhysicalDelta=p?.delta??null;}}
 successful.push(base);
}
const bodily=formations.map(g=>{const o=d.custodyApproachDecisions.find(x=>x.actor===g.actor&&x.result.source.id===g.target),cue=o.result.priorObservation.observation.cue,prior=d.chainReceipts.filter(x=>x.record.actor===g.actor&&x.record.epoch===o.scope.epoch&&x.record.session===o.scope.session&&x.record.scene===o.scope.scene&&x.record.recognizedAt<g.at&&(x.record.outputCue===cue||x.record.sourceCue===cue));return {actor:g.actor,target:g.target,priorMatchingOwnBodilyEffects:prior.map(x=>({t:x.t,effect:x.record.effect,hunger:x.record.hunger,thirst:x.record.thirst,energy:x.record.energy,pain:x.record.pain,source:x.record.sourceTarget,output:x.record.outputTarget,recognition:x.record.recognitionEvent})),laterSameIdentityBody:d.chainReceipts.filter(x=>x.record.actor===g.actor&&x.record.recognizedAt>g.at&&(x.record.sourceTarget===g.target||x.record.outputTarget===g.target)).map(x=>x.record)};});
const report={seed:d.site.ecologySeed,seconds:d.seconds,rawSha256:d.rawSha256,approachOffers:d.custodyApproachOffers.length,approachChoices:d.custodyApproachDecisions.length,events:events.length,offers:offers.length,counts,formations,carePaid,eligible:ticks,actualDecisions:successful,bodily,proofDiagnostics:d.proofDiagnostics};
a.deepEqual(d.proofDiagnostics,[]);fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
