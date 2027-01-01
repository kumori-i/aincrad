// A witnessed physical successor is a candidate for returning to a self-
// experienced goal. Use only prior own paid custody & prior sampled bodily
// effect on distinct objects with the same current visual cue. No source,
// actor, tick, or action is forced. Fixed native optional margin (1.5).
import fs from 'node:fs';import {looseOrigin,ownCustody} from './native-loose-port.mjs';import {attest} from './native-prediction-port.mjs';import {bodyAllows,cue,distance} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';
const output=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path)),origins=d.contacts.map(looseOrigin).filter(Boolean),custody=d.contacts.map(ownCustody).filter(Boolean),physical=d.contacts.map(c=>attest(c.actorId,c)).filter(Boolean),counts={},gates=[],natural=[],blocked=[];
 const note=k=>{counts[k]=(counts[k]??0)+1};
 for(const m of d.menus){
  const actor=m.view.actor,body=d.menuBodies.find(b=>b.actor===actor&&b.t===m.t),needs=body?relevantNeeds(body.body):[];
  const tr=m.trace,base=tr.choices[tr.selected],same=r=>r.actor===actor&&r.epoch===m.view.epoch&&r.scene===m.view.scene;
  if(!body||!bodyAllows(body.body,body.lifecycle)||!needs.length||!m.actualMatch||m.need!=='understanding'||tr.selected!==0||tr.sequence===0||tr.freeHand===0)continue;
  for(const origin of origins.filter(o=>same(o)&&o.at<m.at)){
   const target=origin.output,object=m.view.objects.find(o=>o.id===target&&o.scene===m.view.scene&&o.motion==='still'&&o.count>0);
   if(!object||m.view.inventory.includes(target)||cue(object)!==origin.outputCue||distance(m.view.position,object.position)>80)continue;
   const priorGrip=custody.filter(r=>same(r)&&r.session===origin.session&&r.at<m.at&&r.target!==target&&r.cue===origin.outputCue);
   const priorBody=d.chainReceipts.map(x=>x.record).filter(r=>same(r)&&r.session===origin.session&&r.recognizedAt<m.at&&r.outputTarget!==target&&r.outputCue===origin.outputCue);
   if(!priorGrip.length||!priorBody.some(r=>r.effect==='sustained'&&r.pain==='none'&&needs.some(n=>r[n]==='easing'))||priorBody.some(r=>r.effect==='discomfort'||r.pain!=='none')){note('no-prior-own-benefit-or-grip');continue;}
   const gripMotors=new Set(priorGrip.map(r=>r.motor));
   const relevant=priorBody.filter(r=>r.effect==='sustained'&&r.pain==='none'&&needs.some(n=>r[n]==='easing'));
   if(custody.some(r=>same(r)&&r.target===target&&r.at<m.at)){note('already-held-this-output');continue;}
   const candidate=tr.choices.findIndex(c=>c.action?.targetId===target&&gripMotors.has(c.action.type));
   if(candidate<0){note('no-available-custody-option');continue;}
   if(candidate===tr.selected){natural.push({actor,t:m.t,at:m.at,source:origin.source,target,originAt:origin.at,motor:base.action.type,priorGrip:priorGrip.map(r=>r.event),priorBody:relevant.map(r=>r.recognitionEvent)});note('natural-custody-choice');continue;}
   if(candidate===tr.sequence||candidate===tr.freeHand||!['inspect_object','strike','grasp','pull'].includes(base.action.type)){note('protected-or-not-contact');continue;}
   const c=tr.choices[candidate],gap=base.score-c.score,baseCue=cue(m.view.objects.find(o=>o.id===base.action.targetId));
   if(physical.some(r=>same(r)&&r.session===origin.session&&r.at<m.at&&r.cue===baseCue&&r.motor===base.action.type&&['material-detached','custody-acquired'].includes(r.effect))||d.chainReceipts.some(x=>same(x.record)&&x.record.session===origin.session&&x.record.recognizedAt<m.at&&x.record.sourceCue===baseCue&&x.record.firstMotor===base.action.type&&needs.some(n=>x.record[n]==='easing'))){note('known-incumbent');continue;}
   if(!(gap>0&&gap<1.5)){note('not-close');blocked.push({actor,t:m.t,target,gap,base:base.action,candidate:c.action});continue;}
   const priorAttempt=d.rows.some(x=>x.actorId===actor&&x.row.token.session===origin.session&&x.row.kind==='completion'&&x.row.request?.targetId===target&&x.row.request.type===c.action.type&&x.row.end.at<m.at);
   if(priorAttempt){note('already-attempted-target-motor');continue;}
   gates.push({actor,t:m.t,at:m.at,source:origin.source,target,originAt:origin.at,scope:{actor,session:origin.session,epoch:origin.epoch,scene:origin.scene},priorGrip:priorGrip.map(r=>({event:r.event,target:r.target,at:r.at})),priorBody:relevant.map(r=>({event:r.recognitionEvent,target:r.outputTarget,at:r.recognizedAt})),index:candidate,gap,base:base.action,candidate:c.action,needs});
   note('eligible');
  }
 }
 const out={seed:d.site.ecologySeed,seconds:d.seconds,counts,natural,gates,blocked};output.push(out);console.log(d.site.ecologySeed,counts,'gates',gates.length,'first',gates[0]);
}
fs.writeFileSync(process.argv[2],JSON.stringify(output,null,2)+'\n');
