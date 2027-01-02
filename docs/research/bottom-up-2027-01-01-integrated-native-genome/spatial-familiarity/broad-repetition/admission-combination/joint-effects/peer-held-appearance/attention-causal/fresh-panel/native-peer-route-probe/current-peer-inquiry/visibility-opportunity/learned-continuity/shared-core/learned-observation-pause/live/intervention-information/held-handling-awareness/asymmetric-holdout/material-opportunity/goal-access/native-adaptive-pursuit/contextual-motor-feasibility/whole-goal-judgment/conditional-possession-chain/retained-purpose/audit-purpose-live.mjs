import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {validatePaidReceipt} from './paid-receipt.mjs';import {attestOutputState} from './native-output-state-port.mjs';
import {createPrivateOutputStateMemory} from './private-output-state-memory.mjs';import {createPrivateOperationCost} from './private-operation-cost.mjs';import {createPrivateSourceOutputMemory} from './private-source-output-memory.mjs';
import {conditionalPossessionPlans,proposeConditionalPossessionGoal} from './conditional-possession-plans.mjs';import {createPrivatePossessionIntent} from './private-possession-intent.mjs';import {sampleReceipt} from './native-loose-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const d=JSON.parse(fs.readFileSync(process.argv[2])),h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),K=['actor','session','epoch','scene'],match=(s,r)=>r&&K.every(k=>s[k]===r[k]);let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.possessionOffers.length,1);eq(d.possessionDecisions.length,1);
const g=d.possessionOffers[0],decision=d.possessionDecisions[0],s=g.scope;eq(d.site.ecologySeed,74263);eq(g.t,58510);eq(g.actor,'aster');eq(decision.actualMatch,true);eq(decision.need,'understanding');eq(g.result.reason,'eligible-new-possession-purpose');eq(g.selected,['active','source-only'].includes(d.purposeArm)?g.result.index:0);eq(decision.actual,g.choices[g.selected].action);if(d.purposeArm==='body-withheld')eq(g.withheld.reason,'no-new-supported-possession-purpose');if(d.purposeArm==='rank-withheld')eq(g.withheld.reason,'rank-withheld');
const receipts=[];
for(const c of d.contacts){const v=validatePaidReceipt(c.actorId,c);if(!v.ok)continue;const sx={actor:c.actorId,session:c.begin.token.session,epoch:c.begin.token.epoch,scene:c.start.scene},cost={...sx,event:String(c.completion.eventId),motor:c.request.type,target:c.request.targetId,startedAt:v.clock.startedAt,endedAt:v.clock.endedAt,paid:v.clock.paidSeconds,completed:true},state=attestOutputState(c.actorId,c);receipts.push({t:c.endTick,actor:c.actorId,cost,state})}
eq(receipts,d.possessionReceipts);
let permit=null;const guard=(_,e)=>permit===e?e:null,sm=createPrivateOutputStateMemory(s,guard),cm=createPrivateOperationCost(s,guard),pm=createPrivateSourceOutputMemory(s,guard);
for(const r of receipts.filter(x=>x.t<g.t&&match(s,x.cost))){
 permit=r.cost;eq(cm.receive(r.cost).reason,'retained-own-complete-cost');if(r.state){permit=r.state;eq(sm.receive(r.state).reason,'retained-own-observed-state');const e=r.state;if(e.kind==='source-effect'&&e.state!=='unchanged'){const p={...s,event:e.event,source:e.target,sourceCue:e.cue,detail:e.detail,motor:e.motor,output:e.output,outputCue:e.outputCue,startedAt:e.startedAt,completedAt:e.endedAt,paid:e.paid};permit=p;eq(pm.receive(p).reason,'retained-own-source-output')}}
}
permit=null;eq(sm.inspect(),g.statePrior);eq(cm.inspect(),g.costPrior);eq(pm.inspect(),g.appearancePrior);
const old=d.detailOffers.find(x=>x.t===g.t&&x.actor===g.actor);ok(old);eq(old.args.options,g.args.options);
const q=o=>({...s,at:g.at,target:o.target,cue:o.cue,detail:o.detail,motor:o.motor}),options=g.args.options;
eq(options.map(o=>sm.sourceRead(q(o))),g.args.sourceStates);
const appearance=options.map(o=>{const p={...s,source:o.target,sourceCue:o.cue,detail:o.detail,motor:o.motor,at:g.at},ep=pm.readEpisodic(p);if(ep.reason==='own-source-episodic-expectation')return ep;const abs=pm.read(p);return {reason:abs.detail?.top?'own-distinct-detail-output':'unknown-output',authority:false,top:abs.detail?.top??null,detail:abs.detail??null}});
eq(appearance,g.args.appearance);eq(options.map(o=>cm.read(q(o))),g.args.costs);
const custodies=options.map((o,i)=>{const p=sm.custodyRead({...s,cue:appearance[i].top,at:g.at});return {...p,options:(p.options??[]).map(c=>({...c,cost:cm.read({...s,at:g.at,target:o.target,motor:c.motor})}))}});
eq(custodies,g.args.custodies);
const body=d.chainReceipts.map(x=>x.record).filter(r=>match(s,r)&&r.recognizedAt<g.at);eq(body,g.args.bodyEvidence);
for(const plan of [g.result.chosen])for(const r of plan.bodyRelevance)for(const id of r.events){const e=body.find(e=>e.recognitionEvent===id),f=d.authenticBodyFeedback.find(y=>y.actor===s.actor&&y.feedback.id===e.feedbackId&&y.feedback.ingestionId===e.ingestionId),p=d.metabolicReceipts.find(y=>y.actor===s.actor&&y.event===e.secondEvent&&y.receipt.result.ingestionId===e.ingestionId);ok(e&&f?.authentic&&p&&e[r.need]==='easing');eq(p.receipt.result.code,'SWALLOWED');eq(f.feedback.actionId,e.secondEvent);}
eq(proposeConditionalPossessionGoal(s,g.args,{knownBase:g.knownBase}),g.result);sm.close();cm.close();pm.close();
const prefixFields={rows:'t',decisions:'t',menus:'t',menuBodies:'t',contacts:'endTick',goalSnapshots:'t',bodySamples:'t',authenticBodyFeedback:'t',metabolicReceipts:'t',digestiveTransfers:'t',heldHandlingFrames:'t',frames:'t',chainReceipts:'t',chainQueries:'t',radialLearned:'t',socialObserved:'t',accessOffers:'t',accessDecisions:'t',accessReceipts:'t',motorReceipts:'t',motorOffers:'t',planOffers:'t',planAdmissions:'t',planAccepted:'t',routeOffers:'t',routeDecisions:'t',routeReceipts:'t',detailOffers:'t',sourceReceipts:'t',sourceQueries:'t',possessionReceipts:'t'};
const prefix={};for(const [k,t] of Object.entries(prefixFields)){if(!Array.isArray(d[k]))continue;const x=d[k].filter(v=>Number.isFinite(v[t])&&v[t]<g.t);prefix[k]={count:x.length,sha:h(x)}}
const ordinaryHashes={};for(const [k,v0] of Object.entries(d)){if(['purposeArm','possessionReceipts','possessionOffers','possessionDecisions','intentEvents','followOffers','followDecisions'].includes(k))continue;let v=v0;if(k==='final'){v=structuredClone(v);for(const n of v)delete n.discovery.changeMemory.worldId;}ordinaryHashes[k]=h(v)}
const first=d.contacts.find(c=>c.actorId===g.actor&&c.t===g.t&&same(c.request,decision.actual)),firstProof=first?classifyTypedOutcome(g.actor,first):null,firstState=first?attestOutputState(g.actor,first):null;ok(first&&validatePaidReceipt(g.actor,first).ok);
const targetSource=g.result.chosen.target,origins=d.contacts.filter(c=>c.actorId===g.actor&&c.t>=g.t&&c.request.targetId===targetSource).map(c=>({c,state:attestOutputState(g.actor,c)})).filter(x=>x.state?.kind==='source-effect'&&['loose','held'].includes(x.state.state));const origin=origins[0]??null;
const expectedIntentEvents=[],followOffers=d.followOffers,followDecisions=d.followDecisions;let intentPermit=null;const im=createPrivatePossessionIntent(s,(_,x)=>x===intentPermit?x:null);
let formed=null;
if(g.selected>0&&firstState){intentPermit=firstState;const z=im.form({...s,at:g.at,plan:g.result.chosen},firstState,g.args.bodyEvidence);formed=z;expectedIntentEvents.push({t:first.endTick,actor:g.actor,kind:'form',receipt:firstState,result:z});}
intentPermit=null;
const replay=[];
if(g.selected>0&&first){for(const x of receipts.filter(x=>x.t>first.endTick&&x.state&&match(s,x.state)))replay.push({t:x.t,kind:'receipt',state:x.state});for(const f of followOffers)replay.push({t:f.t,kind:'offer',f});}
else eq(followOffers.length,0);
replay.sort((a,b)=>a.t-b.t||(a.kind==='offer'?-1:1));
for(const e of replay){if(e.kind==='receipt'){if(!im.inspect())continue;intentPermit=e.state;const z=im.observe(e.state);intentPermit=null;if(z.reason!=='unrelated-outcome')expectedIntentEvents.push({t:e.t,actor:g.actor,kind:'observe',receipt:e.state,result:z});continue;}
 const f=e.f;eq(f.actor,g.actor);eq(im.inspect(),f.before);const actualMenu=d.menus.find(m=>m.t===f.t&&m.view.actor===f.actor),o=d.detailOffers.find(x=>x.t===f.t&&x.actor===f.actor);ok(actualMenu&&o);const v=actualMenu.view;
 const options=o.args.options.map(x=>{const y=v.objects.find(z=>z.id===x.target),held=v.inventory.includes(x.target);return {...x,currentlyVisible:!!y,held,peerHeld:!(y&&!held)}});eq(options,f.query.options);
 eq(f.query.bodyEvidence,d.chainReceipts.map(x=>x.record).filter(x=>match(s,x)&&x.recognizedAt<f.at));eq(f.query.knownBase,o.args.knownBase);
 eq(im.read(f.query),f.result);
}
eq(expectedIntentEvents,d.intentEvents);im.close();
ok(followDecisions.length<=1);if(followDecisions.length){const f=followDecisions[0];eq(f.result.reason,'eligible-retained-possession-followup');eq(f.selected,d.purposeArm==='active'?f.result.index:0);eq(f.actualMatch,true);eq(f.need,'understanding');eq(f.actual,f.choices[f.selected].action);}
const f0=followDecisions[0],followPrefix={};if(f0){for(const [k,t] of Object.entries(prefixFields)){if(!Array.isArray(d[k]))continue;const x=d[k].filter(v=>Number.isFinite(v[t])&&v[t]<f0.t);followPrefix[k]={count:x.length,sha:h(x)};}}
const targetUses=[],samples=[],relief=[];let custody=null,output=null;
if(origin){output=origin.state.output;for(const c of d.contacts.filter(x=>x.actorId===g.actor&&x.t>origin.c.t&&x.request.targetId===output)){const p=classifyTypedOutcome(g.actor,c);targetUses.push({event:c.completion.eventId,at:c.start.elapsed,end:c.end.elapsed,motor:c.request.type,terminal:c.completion.result,physical:p.ok?p:null,heldBefore:c.start.inventory.includes(output),heldAfter:c.end.inventory.includes(output)});}
 custody=origin.state.state==='held'?{event:origin.c.completion.eventId,at:origin.c.end.elapsed,paid:origin.c.completion.result.durationSeconds,kind:'source-held'}:targetUses.find(x=>x.physical?.effect==='custody-acquired'&&x.heldAfter&&!x.heldBefore)??null;
 for(const m of d.metabolicReceipts.filter(x=>x.actor===g.actor&&x.request?.type==='sample'&&x.request.targetId===output&&x.receipt.end.at>origin.state.endedAt)){
  const rows=d.rows.filter(z=>z.actorId===g.actor&&same(z.row.token,m.receipt.token)),q=sampleReceipt(rows);ok(q&&q.target===output&&q.event===m.event&&q.ingestion===m.receipt.result.ingestionId);eq(q.at,m.receipt.end.at);
  const f=d.authenticBodyFeedback.filter(x=>x.actor===g.actor&&x.feedback.actionId===q.event&&x.feedback.ingestionId===q.ingestion);for(const x of f){eq(x.authentic,true);ok(x.feedback.at>q.at);if(x.feedback.effect==='sustained'&&x.feedback.pain==='none'&&x.feedback.energy==='easing')relief.push({sample:q,feedback:x.feedback});}
  samples.push({sample:q,feedback:f.map(x=>x.feedback)});
 }
}
const actors=d.final.map(x=>({actor:x.id,energy:x.physiology.availableEnergyKcal,absorbed:x.physiology.totals.absorbedKcal,water:x.physiology.totals.absorbedWaterMl,health:x.physiology.health}));
const result={checks,site:d.site,arm:d.purposeArm,g,decision,prefix,ordinaryHashes,immediate:{event:first.completion.eventId,terminal:first.completion.result,paid:validatePaidReceipt(g.actor,first).clock.paidSeconds,physical:firstProof,state:firstState},origin:origin&&{event:origin.c.completion.eventId,t:origin.c.t,at:origin.c.end.elapsed,terminal:origin.c.completion.result,state:origin.state},formed,intentEvents:d.intentEvents,followOffers,followDecisions,followPrefix,targetUses,custody,samples,relief,actors};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,site:d.site.ecologySeed,arm:d.purposeArm,at:g.at,actual:decision.actual,immediate:result.immediate.terminal,origin:result.origin,formed:formed?.reason??null,follow:followDecisions.map(f=>({at:f.at,actual:f.actual,result:f.result.reason})),intentEvents:d.intentEvents.map(x=>({kind:x.kind,reason:x.result.reason,t:x.t})),custody,samples:samples.map(x=>x.sample.at),relief:relief.map(x=>x.feedback.at),actors}));
