// Shadow composition only: use prior self-discovered procedure ancestry,
// prior observed availability contrasts, and paid own body-state changes.
// No candidate is executed; no selection from hidden outcomes or value labels.
import fs from 'node:fs';import a from 'node:assert/strict';
import {composeStatePrerequisites} from './compose-prerequisite.mjs';
import {createOwnReadinessMemory} from './own-readiness.mjs';
import {createOwnStateTransitionMemory} from './own-state-transition.mjs';
import {ownMenuBatch,readinessCue} from './native-readiness-port.mjs';
import {looseOrigin,ownCustody,sampleReceipt,attestProcedure} from './native-loose-port.mjs';
import {bodyAllows} from './peer-cue.mjs';
import {relevantNeeds} from './body-relevance.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const out=[];let checks=0;
for(let i=3;i<process.argv.length;i+=2){
 const d=JSON.parse(fs.readFileSync(process.argv[i])),transitions=JSON.parse(fs.readFileSync(process.argv[i+1])).results.find(x=>x.seed===d.site.ecologySeed).observed;
 const group=new Map();for(const rr of d.rows){const k=JSON.stringify(rr.row.token);if(!group.has(k))group.set(k,[]);group.get(k).push(rr);}
 const origins=d.contacts.map(looseOrigin).filter(Boolean),custody=d.contacts.map(ownCustody).filter(Boolean),samples=[...group.values()].map(sampleReceipt).filter(Boolean);
 const clean=new Set((d.looseRecords??[]).filter(x=>attestProcedure(x.record.feedback,origins,custody,samples,d.rows)).map(x=>JSON.stringify([x.record.actor,x.record.session,x.record.origin.source,x.record.origin.output,x.record.feedback.recognizedAt])));
 const scopes=new Map(),proposals=[],readiness=[],observed=new Set(),qby=new Map();
 for(const l of d.looseQueries??[]){const k=JSON.stringify([l.actor,l.t]);if(qby.has(k))throw Error('duplicate query');qby.set(k,l);}
 for(const m of d.menus){
  const actor=m.view.actor,l=qby.get(JSON.stringify([actor,m.t]));
  // Use per-individual native action-capture session, no shared knowledge.
  const request=d.rows.find(x=>x.actorId===actor&&x.t===m.t&&x.row.kind==='request'&&x.row.start.epoch===m.view.epoch);
  if(!request)continue;
  const session=request.row.token.session,scope={actor,session,epoch:m.view.epoch,scene:m.view.scene},id=JSON.stringify(scope);
  if(!scopes.has(id))scopes.set(id,{readiness:createOwnReadinessMemory(scope,(owner,x)=>owner===actor?ownMenuBatch(scope,x,DISCOVERY_RULES.reach):null),transition:createOwnStateTransitionMemory(scope,(_,x)=>x)});
  const {readiness:memory,transition}=scopes.get(id);
  for(const r of transitions.filter(x=>x.actor===actor&&x.session===session&&x.epoch===scope.epoch&&x.scene===scope.scene&&x.observed<m.t&&!observed.has(JSON.stringify([id,x.event]))).sort((a,b)=>a.observed-b.observed)){
   a.ok(transition.receive(r));observed.add(JSON.stringify([id,r.event]));checks++;
  }
  const batch=ownMenuBatch(scope,m,DISCOVERY_RULES.reach);if(!batch)continue;
  // Prediction and all queried alternatives occur before this menu becomes memory.
  if(l){
   for(const o of l.options){
    const source=o.choice.action.targetId,firstMotor=o.choice.action.type;
    const sourceView=m.view.objects.find(x=>x.id===source&&x.scene===scope.scene),body=d.menuBodies.find(x=>x.actor===actor&&x.t===m.t);
    if(!sourceView||!(sourceView.count>0)||!bodyAllows(body?.body,body?.lifecycle)||!relevantNeeds(body.body).length||o.index===m.trace.sequence||o.index===m.trace.freeHand||m.trace.selected===m.trace.sequence||m.trace.selected===m.trace.freeHand)continue;
    for(const prior of o.prior){
     const record=d.looseRecords.find(x=>x.t<m.t&&x.record.actor===actor&&x.record.session===session&&x.record.origin.source===prior.source&&x.record.origin.output===prior.output&&x.record.feedback.recognizedAt===prior.at);
     if(!record||record.record.origin.source===source||!relevantNeeds(body.body).some(n=>record.record.feedback[n]==='easing'))continue;
     const known=record.record;const q={...scope,t:m.t,target:'future-output:'+source,cue:known.origin.outputCue,motor:known.custody.motor,context:batch.context};
     const p=memory.predict(q);a.ok(p);checks++;
     const conservative=clean.has(JSON.stringify([actor,session,prior.source,prior.output,prior.at]));
     const base={actor,session,epoch:scope.epoch,scene:scope.scene,conservative,t:m.t,at:m.at,source,firstMotor,prior:{source:prior.source,output:prior.output,at:prior.at},motor:q.motor,cue:q.cue,held:batch.context,tentative:p.tentative,matched:p.matched.length,contextual:p.contextual.p,selected:l.selected===o.index};
     readiness.push(base);
     if(p.tentative!==0)continue;
     // Consider actual offered actions on distinct targets; no direction or
     // motor-specific transition is supplied. Exclude native protected choices.
     const allowed=m.trace.choices.flatMap((c,index)=>{
      if(index===m.trace.sequence||index===m.trace.freeHand||!c.action?.targetId||c.action.targetId===source) return [];
      const target=c.action.targetId,obj=m.view.objects.find(x=>x.id===target&&x.scene===scope.scene);
      return obj?.appearance?[{index,target,cue:readinessCue(obj),motor:c.action.type,permitted:true}]:[];
     });
     const z=composeStatePrerequisites(scope,{t:m.t,state:Number(batch.context),source,target:q.target,cue:q.cue,motor:q.motor},allowed,memory,transition);
     a.equal(z.authority,false);checks++;
     const prep=[];
     for(const option of z.candidates){
      const {index,target,after,transitionEvents,transitionTargets,readinessMatched}=option,c=m.trace.choices[index];
      a.equal(c.action.targetId,target);a.equal(c.action.type,option.motor);checks+=2;
      const effects=d.chainReceipts.filter(x=>x.t<m.t&&x.record.actor===actor&&x.record.session===session&&x.record.outputTarget===target).map(x=>x.record.effect);
      const value=effects.some(x=>['sustained','water relief'].includes(x))?'known-personal-benefit':effects.some(x=>x==='discomfort')?'observed-discomfort':'unknown';
      const actualTransition=transitions.find(x=>x.actor===actor&&x.t===m.t&&x.target===target&&x.motor===c.action.type);
      const chosen=index===m.trace.selected&&m.actualMatch;
      if(chosen&&actualTransition)a.equal(actualTransition.before,Number(batch.context));
      prep.push({index,action:c.action,held:m.view.inventory.includes(target),value,score:c.score,after,transitionEvents,transitionTargets,readinessMatched,chosen,actual:chosen&&actualTransition?{after:actualTransition.after,observed:actualTransition.observed,event:actualTransition.event}:null});
     }
     if(prep.length)proposals.push({...base,prep});
    }
   }
  }
  a.equal(memory.receive(m),batch.rows.length);checks++;
 }
 const allSelected=proposals.flatMap(x=>x.prep.filter(p=>p.chosen).map(p=>({...x,prep:p})));
 const byEvent=new Map();for(const x of allSelected){const k=JSON.stringify([x.actor,x.session,x.t,x.prep.action]);if(!byEvent.has(k))byEvent.set(k,{...x,sourceOptions:[]});byEvent.get(k).sourceOptions.push({source:x.source,motor:x.firstMotor,conservative:x.conservative});}
 const selected=[...byEvent.values()];
 // Validate a naturally chosen state-changing action and whether a previously
 // anticipated first step later became visible/offered and naturally selected.
 // No claim that the prediction caused the natural choice, or that the agent
 // had a committed intention. Restrict to the observed 60s horizon and same
 // body state, source visibility and scope. Count one result per prep event.
 const continuations=[];
 for(const x of selected){
  if(!x.prep.actual||x.prep.actual.after!==x.prep.after)continue;
  const names=x.sourceOptions.filter(y=>y.conservative),firstMenus=[],performed=[];
  for(const m of d.menus){
   if(m.view.actor!==x.actor||m.view.epoch!==x.epoch||m.view.scene!==x.scene||m.t<x.prep.actual.observed||m.t>x.prep.actual.observed+3600)continue;
   if(m.view.inventory.length!==x.prep.after)break;
   for(const y of names){
    if(!m.view.objects.some(o=>o.id===y.source&&o.count>0))continue;
    const available=m.trace.choices.some(c=>c.action?.targetId===y.source&&c.action.type===y.motor);
    if(available&&!firstMenus.some(z=>z.source===y.source&&z.motor===y.motor))firstMenus.push({...y,t:m.t});
    if(available&&m.actualMatch&&m.actual?.targetId===y.source&&m.actual.type===y.motor){
     const release=origins.find(o=>o.actor===x.actor&&o.session===x.session&&o.source===y.source&&o.motor===y.motor&&o.started===m.at);
     if(!performed.some(z=>z.source===y.source&&z.motor===y.motor))performed.push({...y,t:m.t,actualRelease:release?{output:release.output,at:release.at,event:release.event}:null});
    }
   }
  }
  continuations.push({actor:x.actor,t:x.t,prep:x.prep.action,after:x.prep.after,observed:x.prep.actual.observed,value:x.prep.value,knownSourceOptions:names.length,firstMenus,performed});
 }
 const summary={seed:d.site.ecologySeed,queries:readiness.length,distinctMenusQueried:new Set(readiness.map(x=>x.actor+'/'+x.t)).size,blocked:readiness.filter(x=>x.tentative===0).length,available:readiness.filter(x=>x.tentative===1).length,abstained:readiness.filter(x=>x.tentative===null).length,proposals:proposals.length,distinctMenus:new Set(proposals.map(x=>x.actor+'/'+x.t)).size,conservativeMenus:new Set(proposals.filter(x=>x.conservative).map(x=>x.actor+'/'+x.t)).size,candidates:proposals.reduce((s,x)=>s+x.prep.length,0),selected:selected.length,selectedWithEndpoint:selected.filter(x=>x.prep.actual).length,selectedCorrect:selected.filter(x=>x.prep.actual?.after===x.prep.after).length,knownBenefit:proposals.flatMap(x=>x.prep).filter(x=>x.value==='known-personal-benefit').length,unknown:proposals.flatMap(x=>x.prep).filter(x=>x.value==='unknown').length,continuations:continuations.length,conservativeContinuations:continuations.filter(x=>x.knownSourceOptions>0).length,sourceStillAvailable:continuations.filter(x=>x.firstMenus.length).length,sourceActionChosen:continuations.filter(x=>x.performed.length).length,looseReleaseAfterPrep:continuations.filter(x=>x.performed.some(p=>p.actualRelease)).length};
 out.push({summary,selected,continuations,proposals,readiness});
 console.log(summary);
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,out},null,2)+'\n');
