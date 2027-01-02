import fs from 'node:fs';import a from 'node:assert/strict';
import {createPrivateOutputStateMemory} from './private-output-state-memory.mjs';
import {createPrivateSourceOutputMemory} from './private-source-output-memory-v2.mjs';
import {createPrivateOperationCost} from './private-operation-cost.mjs';
import {conditionalPossessionPlans,proposeConditionalPossessionGoal} from './conditional-possession-plans.mjs';
import {attestOutputState} from './native-output-state-port.mjs';
import {validatePaidReceipt} from './paid-receipt.mjs';
import {observedNovelOutputInquiry} from './observed-novel-output-inquiry.mjs';
import {createPrivateObservedSourceOutput} from './private-observed-source-output.mjs';
import {bodyAllows} from './peer-cue.mjs';
const [out,observerFile,...files]=process.argv.slice(2),observerProof=JSON.parse(fs.readFileSync(observerFile)),K=['actor','session','epoch','scene'],match=(s,r)=>r&&K.every(k=>s[k]===r[k]),eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},hash=x=>JSON.stringify(x);let checks=0;const results=[];
for(const [fi,file] of files.entries()){
 const d=JSON.parse(fs.readFileSync(file)),models=new Map(),events=[],reasons={},gaps={},stateQueries=[],appearanceQueries=[],expandedOffers=[],socialCuriosity=[],offers=[],menu=new Map(d.menus.map(m=>[m.view.actor+':'+m.t,m]));
 eq(d.proofDiagnostics.length,0);eq(observerProof.lives[fi].seed,d.site.ecologySeed);for(const w of observerProof.lives[fi].observed)events.push({at:w.r.at,kind:'observed',record:w.r});eq(d.ecologyValidation.accepted,true);
 const get=sx=>{const s=Object.fromEntries(K.map(k=>[k,sx[k]])),key=hash(s);if(!models.has(key)){let permit=null;const guard=(_,e)=>permit===e?e:null,sm=createPrivateOutputStateMemory(s,guard),pm=createPrivateSourceOutputMemory(s,guard),cm=createPrivateOperationCost(s,guard),om=createPrivateObservedSourceOutput(s,guard);models.set(key,{sm,pm,cm,om,push(m,r){permit=r;try{return m.receive(r)}finally{permit=null}}})}return models.get(key)};
 for(const c of d.contacts){
  const v=validatePaidReceipt(c.actorId,c);if(!v.ok)continue;
  const sx={actor:c.actorId,session:c.begin.token.session,epoch:c.begin.token.epoch,scene:c.start.scene},r={...sx,event:String(c.completion.eventId),motor:c.request.type,target:c.request.targetId,startedAt:v.clock.startedAt,endedAt:v.clock.endedAt,paid:v.clock.paidSeconds,completed:true};
  const state=attestOutputState(c.actorId,c);
  events.push({at:r.endedAt,kind:'receipt',cost:r,state});
  if(state?.kind==='source-effect')events.push({at:r.startedAt,kind:'state-query',state});
 }
 for(const x of d.detailOffers)events.push({at:x.at,kind:'menu',offer:x});
 events.sort((a,b)=>a.at-b.at||((a.kind==='receipt'||a.kind==='observed')?1:(b.kind==='receipt'||b.kind==='observed'?-1:0)));
 const evidence=d.chainReceipts.map(x=>x.record);
 const ap=(m,q)=>{
  const ep=m.pm.readEpisodic(q),abs=m.pm.read(q),motor=ep.reason==='own-source-episodic-expectation'?ep:{reason:abs.detail?.top?'own-distinct-detail-output':'unknown-output',authority:false,top:abs.detail?.top??null,detail:abs.detail??null};
  const broad=m.pm.readAppearance(q),peer=m.om.readConsolidated(q);let own=motor,combined=motor;
  if(broad.reason==='own-source-appearance-association'&&(!motor.top||motor.top===broad.top)){if(!motor.top)own=broad;}
  else if(broad.reason==='conflicting-own-appearance-relation'||motor.top&&broad.top&&motor.top!==broad.top)own={reason:'conflicting-own-output-appearance',authority:false,top:null};
  combined=own;
  const safePeer=peer.top&&peer.provenance==='observed-not-experienced'&&peer.options?.length===1&&(['same-visible-source','remembered-source'].includes(peer.level)||['similar-visible-detail','repeated-visible-detail'].includes(peer.level)&&peer.options[0].count>=2);
  // No incremental social inference if ANY prior own source association
  // exists, regardless of which motor made it. Conflicts abstain.
  if(!own.top&&own.reason==='unknown-output'&&broad.reason==='insufficient-own-appearance-relation'&&safePeer)combined={...peer,socialIncrement:true};
  return {motor,own,combined,broad,peer};
 };

 for(const e of events){
  if(e.kind==='observed'){const m=get(e.record);eq(m.push(m.om,e.record).reason,'retained-tentative-observed-source-output');continue;}
  if(e.kind==='receipt'){const m=get(e.cost);eq(m.push(m.cm,e.cost).reason,'retained-own-complete-cost');if(!e.state)continue;
   eq(m.push(m.sm,e.state).reason,'retained-own-observed-state');const r=e.state;
   if(r.kind==='source-effect'&&r.state!=='unchanged'){
    const p={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene,event:r.event,source:r.target,sourceCue:r.cue,detail:r.detail,motor:r.motor,output:r.output,outputCue:r.outputCue,startedAt:r.startedAt,completedAt:r.endedAt,paid:r.paid};eq(m.push(m.pm,p).reason,'retained-own-source-output');
   }continue;
  }
  if(e.kind==='state-query'){const r=e.state,m=get(r),q=m.sm.sourceRead({...Object.fromEntries(K.map(k=>[k,r[k]])),target:r.target,cue:r.cue,detail:r.detail,motor:r.motor,at:e.at});
   if(r.state!=='unchanged'){const aq={...Object.fromEntries(K.map(k=>[k,r[k]])),source:r.target,sourceCue:r.cue,detail:r.detail,motor:r.motor,at:e.at},a0=ap(m,aq);if(a0.own.top||a0.combined.top||a0.motor.top)appearanceQueries.push({actor:r.actor,at:e.at,source:r.target,motor:r.motor,actual:r.outputCue,motorTop:a0.motor.top,ownTop:a0.own.top,combinedTop:a0.combined.top,ownCrossMotor:!a0.motor.top&&Boolean(a0.own.top),socialIncrement:Boolean(a0.combined.socialIncrement),broad:a0.broad,peer:a0.peer});}
   if(q.reason==='tentative-own-source-state'||q.motorOnly?.supported){
    eq(q.authority,false);for(const id of [...(q.events??[]),...(q.motorOnly?.events??[])]){const old=m.sm.inspect().find(x=>x.event===id);ok(old&&old.endedAt<e.at&&old.actor===r.actor)}
    stateQueries.push({actor:r.actor,at:e.at,target:r.target,motor:r.motor,detail:r.detail,actual:r.state,prediction:q,stateCorrect:q.state===r.state,conditionalCorrect:r.state!=='unchanged'&&q.conditionalState===r.state,motorCorrect:q.motorOnly?.state===r.state,motorConditionalCorrect:r.state!=='unchanged'&&q.motorOnly?.conditionalState===r.state});
   }continue;
  }
  const x=e.offer,s=x.scope,m=get(s),n=menu.get(x.actor+':'+x.t);if(!n)continue;const options=x.args.options;
  const q=o=>({...s,at:x.at,target:o.target,cue:o.cue,detail:o.detail,motor:o.motor});
  const sourceStates=options.map(o=>m.sm.sourceRead(q(o)));
  const pred=options.map(o=>ap(m,{...s,source:o.target,sourceCue:o.cue,detail:o.detail,motor:o.motor,at:x.at})),appearance=pred.map(p=>p.motor);
  const costs=options.map(o=>m.cm.read(q(o)));
  const makeCustody=apps=>options.map((o,i)=>{const p=m.sm.custodyRead({...s,cue:apps[i].top,at:x.at});return {...p,options:(p.options??[]).map(c=>({...c,cost:m.cm.read({...s,at:x.at,target:o.target,motor:c.motor})}))}});
  const custodies=makeCustody(appearance);
  const needs=[];if(['waning','low'].includes(x.body.energy))needs.push('energy');if(!['content','ravenous','faint with hunger'].includes(x.body.hunger))needs.push('hunger');if(!['quenched','desperate thirst'].includes(x.body.thirst))needs.push('thirst');
  const bodyEvidence=evidence.filter(r=>match(s,r)&&r.recognizedAt<x.at);
  const args={at:x.at,options,sourceStates,appearance,costs,custodies,bodyEvidence,needs,bodySafe:x.args.bodySafe&&!['full','overfull'].includes(x.body.digestion),protectedRank:!n.actualMatch||n.need!=='understanding'||n.trace.selected!==0||n.trace.sequence===0||n.trace.freeHand===0};
  for(const [i,o] of options.entries()){
   if(!o?.admissible||i===0&&!n.actualMatch)continue;
   const st=sourceStates[i],a0=appearance[i],ct=costs[i],cu=custodies[i];const flags={admissible:true,conditionalSource:['held','loose'].includes(st?.conditionalState),supportedState:st?.supported===true&&st.state===st.conditionalState&&['held','loose'].includes(st.state),knownAppearance:typeof a0?.top==='string',operationBand:Array.isArray(ct?.empiricalResidualBand),custodyKnown:st?.conditionalState==='held'||cu?.options?.some(z=>Array.isArray(z.cost?.empiricalResidualBand)),bodyRelevant:bodyEvidence.some(r=>r.outputCue===a0?.top&&r.effect==='sustained'&&r.pain==='none'&&needs.some(k=>r[k]==='easing'))};
   for(const [k,v] of Object.entries(flags))if(v)gaps[k]=(gaps[k]??0)+1;
  }
  const r=conditionalPossessionPlans(s,args),goal=proposeConditionalPossessionGoal(s,args,{knownBase:x.args.knownBase});
  const ownAppearance=pred.map(p=>p.own),allAppearance=pred.map(p=>p.combined),ownArgs={...args,appearance:ownAppearance,custodies:makeCustody(ownAppearance)},socialArgs={...args,appearance:allAppearance,custodies:makeCustody(allAppearance)},ownPlan=conditionalPossessionPlans(s,ownArgs),socialPlan=conditionalPossessionPlans(s,socialArgs),ownGoal=proposeConditionalPossessionGoal(s,ownArgs,{knownBase:x.args.knownBase}),socialGoal=proposeConditionalPossessionGoal(s,socialArgs,{knownBase:x.args.knownBase});
  const cur=observedNovelOutputInquiry(s,{at:x.at,options,ownAppearance,peerAppearance:allAppearance,sourceStates,alreadyTried:x.args.alreadyTried,ownOutputs:[...m.sm.inspect(),...bodyEvidence.map(r=>({...r,endedAt:r.recognizedAt}))],observations:m.om.inspect(),bodySafe:args.bodySafe,protectedRank:args.protectedRank,knownBase:x.args.knownBase});
  if(cur.reason==='eligible-observed-novel-source-inquiry')socialCuriosity.push({actor:s.actor,t:x.t,at:x.at,body:x.body,actual:n.actual,result:cur,sourceStates:sourceStates[cur.index],appearance:allAppearance[cur.index],own:ownAppearance[cur.index]});
  const ownNew=ownPlan.plans.filter(p=>!r.plans.some(y=>y.index===p.index)&&!pred[p.index].motor.top),socialNew=socialPlan.plans.filter(p=>!ownPlan.plans.some(y=>y.index===p.index)&&pred[p.index].combined.socialIncrement);
  if(ownNew.length||socialNew.length||ownGoal.index!==goal.index||socialGoal.index!==ownGoal.index)expandedOffers.push({actor:s.actor,t:x.t,at:x.at,actual:n.actual,baseResult:r.reason,baseGoal:goal.reason,ownGoal:ownGoal.reason,ownGoalIndex:ownGoal.index??null,socialGoal:socialGoal.reason,socialGoalIndex:socialGoal.index??null,ownNew,socialNew,ownPlans:ownPlan.plans,socialPlans:socialPlan.plans,socialPredictions:socialNew.map(p=>({index:p.index,prediction:pred[p.index].combined}))});
reasons['goal:'+goal.reason]=(reasons['goal:'+goal.reason]??0)+1;reasons[r.reason]=(reasons[r.reason]??0)+1;
  if(r.plans.length){
   // Independently certify every cited body event used for a current purpose.
   for(const p of r.plans)for(const b of p.bodyRelevance)for(const id of b.events){const q=bodyEvidence.find(y=>y.recognitionEvent===id),f=d.authenticBodyFeedback.find(y=>y.actor===s.actor&&y.feedback.id===q.feedbackId&&y.feedback.ingestionId===q.ingestionId),m=d.metabolicReceipts.find(y=>y.actor===s.actor&&y.event===q.secondEvent&&y.receipt.result.ingestionId===q.ingestionId);ok(q&&q.recognizedAt<x.at&&q[b.need]==='easing'&&f&&f.authentic&&m);eq(m.receipt.result.code,'SWALLOWED');eq(f.feedback.actionId,q.secondEvent);}
   const pairs=[];for(const p of r.plans)for(const z of r.plans)if(p.index<z.index&&p.target===z.target&&p.outputCue===z.outputCue&&p.motor!==z.motor&&p.outputState!==z.outputState)pairs.push({indices:[p.index,z.index],states:[p.outputState,z.outputState],first:[p.firstBand,z.firstBand],total:[p.totalPaidBand,z.totalPaidBand],bodyRelevance:p.bodyRelevance.map(y=>y.need),bothUnambiguous:p.unambiguousState&&z.unambiguousState});
   offers.push({actor:s.actor,t:x.t,at:x.at,body:x.body,needs,actual:n.actual,reason:r.reason,selected:r.index??null,goalReason:goal.reason,newGoal:goal.index??null,plans:r.plans,pairs});
  }
 }
 const stateSupported=stateQueries.filter(x=>x.prediction.supported&&x.prediction.state!==null),condSupported=stateQueries.filter(x=>x.prediction.supported&&x.actual!=='unchanged'&&x.prediction.conditionalState!==null),single=stateQueries.filter(x=>x.prediction.reason==='tentative-own-source-state'&&!x.prediction.supported&&x.prediction.state!==null);
 const gen=stateQueries.filter(x=>x.prediction.motorOnly?.supported&&x.prediction.motorOnly.state!==null),genCond=stateQueries.filter(x=>x.actual!=='unchanged'&&x.prediction.motorOnly?.supported&&x.prediction.motorOnly.conditionalState!==null);
 const c0=appearanceQueries.filter(x=>x.ownCrossMotor),sc=appearanceQueries.filter(x=>x.socialIncrement);
 const totals={socialCuriosity:socialCuriosity.length,crossMotorForecasts:c0.length,crossMotorCorrect:c0.filter(x=>x.ownTop===x.actual).length,socialIncrementForecasts:sc.length,socialIncrementCorrect:sc.filter(x=>x.combinedTop===x.actual).length,crossMotorPlanMenus:expandedOffers.filter(x=>x.ownNew.length).length,socialPlanMenus:expandedOffers.filter(x=>x.socialNew.length).length,socialBodyPurposeMenus:expandedOffers.filter(x=>x.socialNew.some(y=>y.bodyRelevance.length&&!y.adverse)).length,socialNewGoalMenus:expandedOffers.filter(x=>x.socialGoal==='eligible-new-possession-purpose'&&x.socialGoalIndex!==x.ownGoalIndex&&x.socialNew.some(y=>y.index===x.socialGoalIndex)).length,sourceQueries:stateQueries.length,motorSupported:gen.length,motorCorrect:gen.filter(x=>x.motorCorrect).length,motorConditionalSupported:genCond.length,motorConditionalCorrect:genCond.filter(x=>x.motorConditionalCorrect).length,singleQueries:single.length,singleCorrect:single.filter(x=>x.stateCorrect).length,stateSupported:stateSupported.length,stateCorrect:stateSupported.filter(x=>x.stateCorrect).length,conditionalSupported:condSupported.length,conditionalCorrect:condSupported.filter(x=>x.conditionalCorrect).length,menus:d.detailOffers.length,planMenus:offers.length,bodyPurposeMenus:offers.filter(x=>x.plans.some(p=>p.bodyRelevance.length&&!p.adverse)).length,pairMenus:offers.filter(x=>x.pairs.length).length,bodyPairMenus:offers.filter(x=>x.pairs.some(p=>p.bodyRelevance.length)).length,eligible:offers.filter(x=>x.reason==='eligible-conditional-possession-comparison').length,newPurpose:offers.filter(x=>x.goalReason==='eligible-new-possession-purpose').length};
 const r={seed:d.site.ecologySeed,mode:d.mosaicArm,seconds:d.seconds,reasons,gaps,...totals,stateQueries,offers,appearanceQueries,expandedOffers,socialCuriosityRows:socialCuriosity};results.push(r);console.log(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k])=>!['stateQueries','offers','appearanceQueries','expandedOffers','socialCuriosityRows'].includes(k)))));
}
const total={checks,lives:results.length};for(const k of ['socialCuriosity','crossMotorForecasts','crossMotorCorrect','socialIncrementForecasts','socialIncrementCorrect','crossMotorPlanMenus','socialPlanMenus','socialBodyPurposeMenus','socialNewGoalMenus','sourceQueries','motorSupported','motorCorrect','motorConditionalSupported','motorConditionalCorrect','singleQueries','singleCorrect','stateSupported','stateCorrect','conditionalSupported','conditionalCorrect','menus','planMenus','bodyPurposeMenus','pairMenus','bodyPairMenus','eligible','newPurpose'])total[k]=results.reduce((s,x)=>s+x[k],0);
fs.writeFileSync(out,JSON.stringify({total,lives:results},null,2)+'\n');console.log(JSON.stringify(total));
