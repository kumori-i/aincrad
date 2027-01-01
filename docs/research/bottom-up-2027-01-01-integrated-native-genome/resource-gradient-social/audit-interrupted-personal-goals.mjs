// Passive audit only: a candidate intention formed from a naturally selected,
// actually paid own custody of its earlier witnessed output. It uses the
// same own evidence rules as the retained-goal calibration, but does not
// ascribe intent to an unmodified native decision. Identify genuine care /
// feasibility interruptions and later exact identity resumption cues.
import fs from 'node:fs';import a from 'node:assert/strict';
import {looseOrigin,ownCustody,sampleReceipt} from './native-loose-port.mjs';
import {attest} from './native-prediction-port.mjs';import {formLearnedOutputGoal,LEARNED_OUTPUT_GOAL_RULES} from './learned-output-goal.mjs';
import {bodyAllows,cue} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';
const key=x=>JSON.stringify(x),same=(s,r)=>r&&['actor','session','epoch','scene'].every(k=>s[k]===r[k]);let checks=0;const out=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),menus=new Map(d.menus.map(m=>[key([m.view.actor,m.t]),m])),body=new Map(d.menuBodies.map(b=>[key([b.actor,b.t]),b])),origins=d.contacts.map(looseOrigin).filter(Boolean),grips=d.contacts.map(c=>({contact:c,grip:ownCustody(c)})).filter(x=>x.grip),bodyRecords=d.chainReceipts.map(x=>x.record),physical=d.contacts.map(c=>attest(c.actorId,c)).filter(Boolean),byToken=new Map();
 for(const r of d.rows){const k=key(r.row.token);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(r);}
 const samples=[...byToken.values()].map(sampleReceipt).filter(Boolean),formed=[],interruptions=[],gates=[],lookalikes=[],counts={};
 const note=k=>{counts[k]=(counts[k]??0)+1;};
 for(const {contact:c,grip:g} of grips){
  const actor=g.actor,scope={actor,session:g.session,epoch:g.epoch,scene:g.scene},origin=origins.find(o=>same(scope,o)&&o.output===g.target&&o.at<g.started);if(!origin)continue;
  if(grips.some(x=>same(scope,x.grip)&&x.grip.target===g.target&&x.grip.at<g.started))continue;
  const m=menus.get(key([actor,c.t])),b=body.get(key([actor,c.t]));if(!m||!b||!m.actualMatch||m.need!=='understanding'||!bodyAllows(b.body,b.lifecycle)||m.actual?.targetId!==g.target||m.actual.type!==g.motor)continue;
  const needs=relevantNeeds(b.body);if(!needs.length)continue;
  const priorGrip=grips.filter(x=>same(scope,x.grip)&&x.grip.target!==g.target&&x.grip.cue===g.cue&&x.grip.at<m.at);if(!priorGrip.length)continue;
  const evidence=bodyRecords.filter(r=>same(scope,r)&&r.outputCue===g.cue&&r.outputTarget!==g.target&&r.recognizedAt<m.at);
  if(evidence.some(r=>r.effect==='discomfort'||r.pain!=='none'))continue;
  const prior=evidence.filter(r=>r.effect==='sustained'&&needs.some(n=>r[n]==='easing'));
  const offer={scope,t:c.t,at:m.at,gate:{origin:{output:g.target,outputCue:g.cue,event:origin.event},choice:{action:m.actual},priorBody:prior.map(r=>({event:r.recognitionEvent})),needs}};
  const goal=formLearnedOutputGoal(scope,offer,g,bodyRecords,c.endTick);
  if(!goal){note('insufficient-goal-formation');continue;}
  formed.push({goal,formation:c.endTick,at:g.at,originAt:origin.at,actualChoice:m.actual});
  let interrupted=null,offeredBefore=false,needLost=false,custodyLost=false,lookCount=0,considered=new Set();
  const relevant=bodyRecords.filter(r=>same(scope,r)&&r.outputTarget===g.target);
  for(const z of d.decisions.filter(z=>z.actor===actor&&z.epoch===scope.epoch&&z.t>c.endTick)){
   if(samples.some(x=>same(scope,x)&&x.target===g.target&&x.at>g.at&&x.at<z.at)){note(interrupted?'completed-after-interruption':'completed-without-interruption');break;}
   const laterMenu=menus.get(key([actor,z.t])),laterBody=body.get(key([actor,z.t]));
   if(!laterMenu){
    if(['water','rest','safety','food'].includes(z.need)&&!(z.action.targetId===g.target&&goal.paths.some(p=>p.motor===z.action.type))){
     if(!interrupted)interrupted={t:z.t,at:z.at,reason:'ordinary-care-or-other-need',need:z.need,action:z.action,offeredBefore};
    }
    continue;
   }
   if(laterMenu.view.scene!==scope.scene){if(!interrupted)interrupted={t:z.t,at:z.at,reason:'scene-change',offeredBefore};continue;}
   const item=laterMenu.view.objects.find(r=>r.id===g.target&&r.scene===scope.scene),held=laterMenu.view.inventory.includes(g.target),matching=held&&cue(item)===g.cue&&item.count>0;
   const currentNeeds=laterBody?relevantNeeds(laterBody.body):[],currentPaths=goal.paths.filter(p=>currentNeeds.includes(p.need));
   const options=laterMenu.trace.choices.flatMap((q,index)=>q.action.targetId===g.target&&currentPaths.some(p=>p.motor===q.action.type)?[{q,index}]:[]);
   const feasible=matching&&laterBody&&bodyAllows(laterBody.body,laterBody.lifecycle)&&currentPaths.length>0&&options.length>0&&laterMenu.actualMatch&&laterMenu.need==='understanding';
   if(!matching)custodyLost=true;
   if(!currentPaths.length)needLost=true;
   if(!feasible){
    if(!interrupted)interrupted={t:z.t,at:z.at,reason:!matching?'own-custody-or-cue-unavailable':!currentPaths.length?'need-not-currently-relevant':!options.length?'learned-next-motor-unavailable':'care-or-priority',offeredBefore};
    if(!matching||!currentPaths.length){
     const distinct=laterMenu.trace.choices.filter(q=>q.action?.targetId!==g.target&&goal.paths.some(p=>p.motor===q.action.type)&&laterMenu.view.objects.some(o=>o.id===q.action.targetId&&cue(o)===g.cue));
     if(distinct.length){lookCount++;lookalikes.push({actor,goalTarget:g.target,t:z.t,at:z.at,reason:!matching?'goal-target-unavailable':'goal-need-changed',lookalike:distinct.map(q=>q.action.targetId)});}
    }
    continue;
   }
   if(!interrupted){offeredBefore=true;continue;}
   // A different bodily event or a paid refusal on this target must be
   // considered before calling this a resumption; exact fresh held identity.
   if(relevant.some(r=>r.recognizedAt<z.at&&(r.effect==='discomfort'||r.pain!=='none'))){note('own-adverse-after-formation');break;}
   if(custodyLost&&!grips.some(x=>same(scope,x.grip)&&x.grip.target===g.target&&x.grip.at>=interrupted.at&&x.grip.at<z.at)){note('no-exact-reacquisition');continue;}
   const age=z.at-goal.formedAt,delay=z.at-interrupted.at;if(!(delay>0))continue;
   const tr=laterMenu.trace,base=tr.choices[tr.selected],candidate=options[0],gap=base.score-candidate.q.score,baseCue=cue(laterMenu.view.objects.find(o=>o.id===base.action.targetId));
   const alreadySelected=options.some(o=>o.index===tr.selected);
   const oldKnown=physical.some(r=>same(scope,r)&&r.at<z.at&&r.cue===baseCue&&r.motor===base.action.type&&['material-detached','custody-acquired'].includes(r.effect))||bodyRecords.some(r=>same(scope,r)&&r.recognizedAt<z.at&&r.sourceCue===baseCue&&r.firstMotor===base.action.type&&currentNeeds.some(n=>r[n]==='easing'));
   const eligible=!alreadySelected&&tr.selected===0&&tr.sequence!==0&&tr.freeHand!==0&&candidate.index!==tr.sequence&&candidate.index!==tr.freeHand&&['inspect_object','strike','grasp','pull'].includes(base.action.type)&&base.action.targetId!==goal.target&&!!baseCue&&!oldKnown&&gap>0&&gap<1.5;
   const resumed=samples.find(r=>same(scope,r)&&r.target===g.target&&r.started>=z.at&&r.started<z.at+1e-7);
   const result={actor,scope,goal,interrupted,resumption:{t:z.t,at:z.at,age,delay,longerThanActiveHorizon:age>LEARNED_OUTPUT_GOAL_RULES.maxSeconds,heldReacquired:custodyLost,needReturned:needLost,base:base.action,candidate:candidate.q.action,gap,naturalSelected:alreadySelected,eligible,actualPaidSample:resumed?{event:resumed.event,at:resumed.at,ingestion:resumed.ingestion}:null},lookalikeMenus:lookCount};
   if(!considered.size){interruptions.push(result);considered.add('first');note('first-genuine-offer-after-interruption');}
   if(eligible){gates.push(result);note('eligible-retrieval-calibration');break;}
   if(alreadySelected)break;
  }
  if(interrupted&&!considered.size)note('interruption-no-later-eligible-visible-offer');
 }
 const summary={seed:d.site.ecologySeed,seconds:d.seconds,formed:formed.length,resumptions:interruptions.length,longResumptions:interruptions.filter(x=>x.resumption.longerThanActiveHorizon).length,careInterrupted:interruptions.filter(x=>x.interrupted.reason==='ordinary-care-or-other-need').length,naturalSelected:interruptions.filter(x=>x.resumption.naturalSelected).length,naturalPaidSample:interruptions.filter(x=>x.resumption.actualPaidSample).length,lookalikeMenus:new Set(lookalikes.map(x=>x.actor+'/'+x.t)).size,eligible:gates.length,longEligible:gates.filter(x=>x.resumption.longerThanActiveHorizon).length,counts};
 out.push({summary,formed,interruptions,gates,lookalikes});console.log(JSON.stringify(summary));
}
fs.writeFileSync(process.argv[2],JSON.stringify({out,authority:false,interpretation:'natural custody + earlier own body evidence forms shadow goal hypothesis, no causal claim'},null,2)+'\n');
