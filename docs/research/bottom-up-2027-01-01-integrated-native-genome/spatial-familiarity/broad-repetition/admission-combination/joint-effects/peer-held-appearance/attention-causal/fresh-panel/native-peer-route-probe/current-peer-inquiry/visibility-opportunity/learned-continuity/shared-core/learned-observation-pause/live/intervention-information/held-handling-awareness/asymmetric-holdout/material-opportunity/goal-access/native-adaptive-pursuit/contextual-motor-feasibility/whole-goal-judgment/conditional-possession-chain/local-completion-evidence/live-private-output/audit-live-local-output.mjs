import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createNativeLiveLocalOutput} from './native-live-local-output.mjs';import {attestOutputState} from './native-output-state-port.mjs';import {attestLocalCompletion} from './native-local-completion-proof.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {validatePaidReceipt} from './paid-receipt.mjs';
const [out,file]=process.argv.slice(2),d=JSON.parse(fs.readFileSync(file)),h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const key=x=>JSON.stringify(x),S=c=>({actor:c.actorId,session:c.begin.token.session,epoch:c.begin.token.epoch,scene:c.start.scene}),models=new Map(),model=c=>{const k=key(S(c));if(!models.has(k))models.set(k,createNativeLiveLocalOutput(S(c)));return models.get(k)};
const cs=new Map(d.contacts.map(c=>[key(c.begin.token),c])),recovered=[],changes=[],metrics={strict:{whole:0,wholeCorrect:0,conditional:0,conditionalCorrect:0,brier:0,appearance:0,appearanceCorrect:0},enhanced:{whole:0,wholeCorrect:0,conditional:0,conditionalCorrect:0,brier:0,appearance:0,appearanceCorrect:0},strictLabels:0,changedProbabilities:0,changedBrierStrict:0,changedBrierEnhanced:0},forecasts=new Map();
const entries=[...d.localForecasts.map(x=>({t:x.t,phase:0,x})),...d.localReceipts.map(x=>({t:x.t,phase:1,x}))].sort((x,y)=>x.t-y.t||x.phase-y.phase);
let censored=0;
for(const e of entries){const x=e.x;
 if(e.phase===0){
  const c=cs.get(key(x.token));if(!c){censored++;continue;}
  const z=model(c).query(c);eq(z,x.forecast);forecasts.set(key(x.token),z);
 }else{
  const c=d.contacts.find(y=>y.actorId===x.actor&&y.completion.eventId===x.event&&y.endTick===x.t);ok(c);
  const priorFrames=d.frames.filter(f=>f.actor===c.actorId&&f.t<c.endTick).slice(-2),z=model(c).receive(c,priorFrames);eq(z,x.result);
  const strict=attestOutputState(c.actorId,c);eq(z.strict,strict);
  if(z.extra){
   eq(strict,null);const own=attestLocalCompletion(c.actorId,c,priorFrames);eq(own,z.extra);eq(own.detail,null);ok(z.enhancedResult.state.reason==='retained-own-observed-state'&&z.enhancedResult.output.reason==='retained-own-source-output');
   const peers=d.contacts.filter(p=>p.actorId!==c.actorId&&p.request.targetId===c.request.targetId&&p.end.elapsed>c.start.elapsed&&p.end.elapsed<c.end.elapsed).map(p=>({actor:p.actorId,event:p.completion.eventId,at:p.end.elapsed,proof:classifyTypedOutcome(p.actorId,p)})).filter(p=>p.proof.ok&&p.proof.effect==='material-detached');
   recovered.push({t:x.t,actor:x.actor,local:own,frames:priorFrames,peerAudit:peers.map(p=>({actor:p.actor,event:p.event,at:p.at,output:p.proof.evidence.successor.id}))});
  }
  const f=forecasts.get(key(c.begin.token));if(strict?.kind!=='source-effect'||!f)continue;metrics.strictLabels++;
  const y=strict.state==='unchanged'?0:1;
  for(const k of ['strict','enhanced']){const r=f[k],p=f[k+'P'],ap=f[k+'Appearance'],m=metrics[k];if(r.supported&&r.state){m.whole++;if(r.state===strict.state)m.wholeCorrect++;}if(y&&r.supported&&r.conditionalState){m.conditional++;if(r.conditionalState===strict.state)m.conditionalCorrect++;}m.brier+=(p.probability-y)**2;if(y&&ap.basic?.top){m.appearance++;if(ap.basic.top===strict.outputCue)m.appearanceCorrect++;}}
  if(f.strictP.probability!==f.enhancedP.probability){metrics.changedProbabilities++;metrics.changedBrierStrict+=(f.strictP.probability-y)**2;metrics.changedBrierEnhanced+=(f.enhancedP.probability-y)**2;}
  if(!same([f.strict.supported,f.strict.state,f.strict.conditionalState,f.strictAppearance.basic?.top],[f.enhanced.supported,f.enhanced.state,f.enhanced.conditionalState,f.enhancedAppearance.basic?.top]))changes.push({t:c.t,actor:c.actorId,event:c.completion.eventId,actual:strict,forecast:f});
 }
}
eq(Object.fromEntries([...models].map(([k,p])=>[k,p.inspect()])),d.localFinal);
const flds={rows:'t',decisions:'t',menus:'t',menuBodies:'t',contacts:'endTick',goalSnapshots:'t',bodySamples:'t',authenticBodyFeedback:'t',metabolicReceipts:'t',digestiveTransfers:'t',heldHandlingFrames:'t',frames:'t',chainReceipts:'t',chainQueries:'t',radialLearned:'t',socialObserved:'t',accessOffers:'t',accessDecisions:'t',accessReceipts:'t',motorReceipts:'t',motorOffers:'t',planOffers:'t',planAdmissions:'t',planAccepted:'t',routeOffers:'t',routeDecisions:'t',routeReceipts:'t',detailOffers:'t',sourceReceipts:'t',sourceQueries:'t'},prefix={},inclusive900={};for(const [k,t] of Object.entries(flds))if(Array.isArray(d[k])){const v=d[k].filter(x=>Number.isFinite(x[t])&&x[t]<54000);prefix[k]={n:v.length,sha:h(v)};const inc=d[k].filter(x=>Number.isFinite(x[t])&&x[t]<=54000);inclusive900[k]={n:inc.length,sha:h(inc)};}
const result={checks,site:d.site,seconds:d.seconds,receipts:d.localReceipts.length,forecasts:d.localForecasts.length,censored,recovered,changes,metrics,prefix,inclusive900,finalCounts:Object.fromEntries([...models].map(([k,p])=>[k,Object.fromEntries(Object.entries(p.inspect()).map(([i,v])=>[i,v.length]))]))};fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:d.site.ecologySeed,seconds:d.seconds,receipts:result.receipts,forecasts:result.forecasts,censored,recovered:recovered.map(x=>({at:x.local.endedAt,actor:x.actor,event:x.local.event,output:x.local.output,peer:x.peerAudit.length})),changedComparisons:changes.length,metrics,finalCounts:result.finalCounts}));
