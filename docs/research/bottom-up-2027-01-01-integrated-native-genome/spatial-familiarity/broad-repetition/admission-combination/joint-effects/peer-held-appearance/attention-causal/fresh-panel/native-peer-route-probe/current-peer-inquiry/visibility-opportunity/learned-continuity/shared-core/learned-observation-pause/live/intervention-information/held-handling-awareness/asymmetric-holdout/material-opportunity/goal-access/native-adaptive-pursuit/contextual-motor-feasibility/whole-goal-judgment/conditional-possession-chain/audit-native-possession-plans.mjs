import fs from 'node:fs';import a from 'node:assert/strict';
import {createPrivateOutputStateMemory} from './private-output-state-memory.mjs';
import {createPrivateSourceOutputMemory} from './private-source-output-memory.mjs';
import {createPrivateOperationCost} from './private-operation-cost.mjs';
import {conditionalPossessionPlans,proposeConditionalPossessionGoal} from './conditional-possession-plans.mjs';
import {attestOutputState} from './native-output-state-port.mjs';
import {validatePaidReceipt} from './paid-receipt.mjs';
import {bodyAllows} from './peer-cue.mjs';
const [out,...files]=process.argv.slice(2),K=['actor','session','epoch','scene'],match=(s,r)=>r&&K.every(k=>s[k]===r[k]),eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},hash=x=>JSON.stringify(x);let checks=0;const results=[];
for(const file of files){
 const d=JSON.parse(fs.readFileSync(file)),models=new Map(),events=[],reasons={},gaps={},stateQueries=[],offers=[],menu=new Map(d.menus.map(m=>[m.view.actor+':'+m.t,m]));
 eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const get=sx=>{const s=Object.fromEntries(K.map(k=>[k,sx[k]])),key=hash(s);if(!models.has(key)){let permit=null;const guard=(_,e)=>permit===e?e:null,sm=createPrivateOutputStateMemory(s,guard),pm=createPrivateSourceOutputMemory(s,guard),cm=createPrivateOperationCost(s,guard);models.set(key,{sm,pm,cm,push(m,r){permit=r;try{return m.receive(r)}finally{permit=null}}})}return models.get(key)};
 for(const c of d.contacts){
  const v=validatePaidReceipt(c.actorId,c);if(!v.ok)continue;
  const sx={actor:c.actorId,session:c.begin.token.session,epoch:c.begin.token.epoch,scene:c.start.scene},r={...sx,event:String(c.completion.eventId),motor:c.request.type,target:c.request.targetId,startedAt:v.clock.startedAt,endedAt:v.clock.endedAt,paid:v.clock.paidSeconds,completed:true};
  const state=attestOutputState(c.actorId,c);
  events.push({at:r.endedAt,kind:'receipt',cost:r,state});
  if(state?.kind==='source-effect')events.push({at:r.startedAt,kind:'state-query',state});
 }
 for(const x of d.detailOffers)events.push({at:x.at,kind:'menu',offer:x});
 events.sort((a,b)=>a.at-b.at||((a.kind==='receipt')?1:(b.kind==='receipt'?-1:0)));
 const evidence=d.chainReceipts.map(x=>x.record);
 for(const e of events){
  if(e.kind==='receipt'){const m=get(e.cost);eq(m.push(m.cm,e.cost).reason,'retained-own-complete-cost');if(!e.state)continue;
   eq(m.push(m.sm,e.state).reason,'retained-own-observed-state');const r=e.state;
   if(r.kind==='source-effect'&&r.state!=='unchanged'){
    const p={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene,event:r.event,source:r.target,sourceCue:r.cue,detail:r.detail,motor:r.motor,output:r.output,outputCue:r.outputCue,startedAt:r.startedAt,completedAt:r.endedAt,paid:r.paid};eq(m.push(m.pm,p).reason,'retained-own-source-output');
   }continue;
  }
  if(e.kind==='state-query'){const r=e.state,m=get(r),q=m.sm.sourceRead({...Object.fromEntries(K.map(k=>[k,r[k]])),target:r.target,cue:r.cue,detail:r.detail,motor:r.motor,at:e.at});
   if(q.reason==='tentative-own-source-state'||q.motorOnly?.supported){
    eq(q.authority,false);for(const id of [...(q.events??[]),...(q.motorOnly?.events??[])]){const old=m.sm.inspect().find(x=>x.event===id);ok(old&&old.endedAt<e.at&&old.actor===r.actor)}
    stateQueries.push({actor:r.actor,at:e.at,target:r.target,motor:r.motor,detail:r.detail,actual:r.state,prediction:q,stateCorrect:q.state===r.state,conditionalCorrect:r.state!=='unchanged'&&q.conditionalState===r.state,motorCorrect:q.motorOnly?.state===r.state,motorConditionalCorrect:r.state!=='unchanged'&&q.motorOnly?.conditionalState===r.state});
   }continue;
  }
  const x=e.offer,s=x.scope,m=get(s),n=menu.get(x.actor+':'+x.t);if(!n)continue;const options=x.args.options;
  const q=o=>({...s,at:x.at,target:o.target,cue:o.cue,detail:o.detail,motor:o.motor});
  const sourceStates=options.map(o=>m.sm.sourceRead(q(o)));
  const appearance=options.map(o=>{const p={...s,source:o.target,sourceCue:o.cue,detail:o.detail,motor:o.motor,at:x.at},ep=m.pm.readEpisodic(p);if(ep.reason==='own-source-episodic-expectation')return ep;const abs=m.pm.read(p);return {reason:abs.detail?.top?'own-distinct-detail-output':'unknown-output',authority:false,top:abs.detail?.top??null,detail:abs.detail??null}});
  const costs=options.map(o=>m.cm.read(q(o)));
  const custodies=options.map((o,i)=>{const p=m.sm.custodyRead({...s,cue:appearance[i].top,at:x.at});return {...p,options:(p.options??[]).map(c=>({...c,cost:m.cm.read({...s,at:x.at,target:o.target,motor:c.motor})}))}});
  const needs=[];if(['waning','low'].includes(x.body.energy))needs.push('energy');if(!['content','ravenous','faint with hunger'].includes(x.body.hunger))needs.push('hunger');if(!['quenched','desperate thirst'].includes(x.body.thirst))needs.push('thirst');
  const bodyEvidence=evidence.filter(r=>match(s,r)&&r.recognizedAt<x.at);
  const args={at:x.at,options,sourceStates,appearance,costs,custodies,bodyEvidence,needs,bodySafe:x.args.bodySafe&&!['full','overfull'].includes(x.body.digestion),protectedRank:!n.actualMatch||n.need!=='understanding'||n.trace.selected!==0||n.trace.sequence===0||n.trace.freeHand===0};
  for(const [i,o] of options.entries()){
   if(!o?.admissible||i===0&&!n.actualMatch)continue;
   const st=sourceStates[i],a0=appearance[i],ct=costs[i],cu=custodies[i];const flags={admissible:true,conditionalSource:['held','loose'].includes(st?.conditionalState),supportedState:st?.supported===true&&st.state===st.conditionalState&&['held','loose'].includes(st.state),knownAppearance:typeof a0?.top==='string',operationBand:Array.isArray(ct?.empiricalResidualBand),custodyKnown:st?.conditionalState==='held'||cu?.options?.some(z=>Array.isArray(z.cost?.empiricalResidualBand)),bodyRelevant:bodyEvidence.some(r=>r.outputCue===a0?.top&&r.effect==='sustained'&&r.pain==='none'&&needs.some(k=>r[k]==='easing'))};
   for(const [k,v] of Object.entries(flags))if(v)gaps[k]=(gaps[k]??0)+1;
  }
  const r=conditionalPossessionPlans(s,args),goal=proposeConditionalPossessionGoal(s,args,{knownBase:x.args.knownBase});reasons['goal:'+goal.reason]=(reasons['goal:'+goal.reason]??0)+1;reasons[r.reason]=(reasons[r.reason]??0)+1;
  if(r.plans.length){
   // Independently certify every cited body event used for a current purpose.
   for(const p of r.plans)for(const b of p.bodyRelevance)for(const id of b.events){const q=bodyEvidence.find(y=>y.recognitionEvent===id),f=d.authenticBodyFeedback.find(y=>y.actor===s.actor&&y.feedback.id===q.feedbackId&&y.feedback.ingestionId===q.ingestionId),m=d.metabolicReceipts.find(y=>y.actor===s.actor&&y.event===q.secondEvent&&y.receipt.result.ingestionId===q.ingestionId);ok(q&&q.recognizedAt<x.at&&q[b.need]==='easing'&&f&&f.authentic&&m);eq(m.receipt.result.code,'SWALLOWED');eq(f.feedback.actionId,q.secondEvent);}
   const pairs=[];for(const p of r.plans)for(const z of r.plans)if(p.index<z.index&&p.target===z.target&&p.outputCue===z.outputCue&&p.motor!==z.motor&&p.outputState!==z.outputState)pairs.push({indices:[p.index,z.index],states:[p.outputState,z.outputState],first:[p.firstBand,z.firstBand],total:[p.totalPaidBand,z.totalPaidBand],bodyRelevance:p.bodyRelevance.map(y=>y.need),bothUnambiguous:p.unambiguousState&&z.unambiguousState});
   offers.push({actor:s.actor,t:x.t,at:x.at,body:x.body,needs,actual:n.actual,reason:r.reason,selected:r.index??null,goalReason:goal.reason,newGoal:goal.index??null,plans:r.plans,pairs});
  }
 }
 const stateSupported=stateQueries.filter(x=>x.prediction.supported&&x.prediction.state!==null),condSupported=stateQueries.filter(x=>x.prediction.supported&&x.actual!=='unchanged'&&x.prediction.conditionalState!==null),single=stateQueries.filter(x=>x.prediction.reason==='tentative-own-source-state'&&!x.prediction.supported&&x.prediction.state!==null);
 const gen=stateQueries.filter(x=>x.prediction.motorOnly?.supported&&x.prediction.motorOnly.state!==null),genCond=stateQueries.filter(x=>x.actual!=='unchanged'&&x.prediction.motorOnly?.supported&&x.prediction.motorOnly.conditionalState!==null);
 const totals={sourceQueries:stateQueries.length,motorSupported:gen.length,motorCorrect:gen.filter(x=>x.motorCorrect).length,motorConditionalSupported:genCond.length,motorConditionalCorrect:genCond.filter(x=>x.motorConditionalCorrect).length,singleQueries:single.length,singleCorrect:single.filter(x=>x.stateCorrect).length,stateSupported:stateSupported.length,stateCorrect:stateSupported.filter(x=>x.stateCorrect).length,conditionalSupported:condSupported.length,conditionalCorrect:condSupported.filter(x=>x.conditionalCorrect).length,menus:d.detailOffers.length,planMenus:offers.length,bodyPurposeMenus:offers.filter(x=>x.plans.some(p=>p.bodyRelevance.length&&!p.adverse)).length,pairMenus:offers.filter(x=>x.pairs.length).length,bodyPairMenus:offers.filter(x=>x.pairs.some(p=>p.bodyRelevance.length)).length,eligible:offers.filter(x=>x.reason==='eligible-conditional-possession-comparison').length,newPurpose:offers.filter(x=>x.goalReason==='eligible-new-possession-purpose').length};
 const r={seed:d.site.ecologySeed,mode:d.mosaicArm,seconds:d.seconds,reasons,gaps,...totals,stateQueries,offers};results.push(r);console.log(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k])=>!['stateQueries','offers'].includes(k)))));
}
const total={checks,lives:results.length};for(const k of ['sourceQueries','motorSupported','motorCorrect','motorConditionalSupported','motorConditionalCorrect','singleQueries','singleCorrect','stateSupported','stateCorrect','conditionalSupported','conditionalCorrect','menus','planMenus','bodyPurposeMenus','pairMenus','bodyPairMenus','eligible','newPurpose'])total[k]=results.reduce((s,x)=>s+x[k],0);
fs.writeFileSync(out,JSON.stringify({total,lives:results},null,2)+'\n');console.log(JSON.stringify(total));
