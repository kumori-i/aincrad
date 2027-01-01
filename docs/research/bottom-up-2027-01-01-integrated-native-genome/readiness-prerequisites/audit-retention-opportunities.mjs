// Audit whether an independently predicted preparation selected by ordinary
// behavior leads to a genuine close alternative in a subsequent actual menu.
// Frozen existing optional policy margin (1.5), never retuned to find a gate.
import fs from 'node:fs';import a from 'node:assert/strict';
import {bodyAllows,cue} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';import {attest} from './native-prediction-port.mjs';
const plan=JSON.parse(fs.readFileSync(process.argv[2])),results=[];
for(const f of process.argv.slice(4)){
 const d=JSON.parse(fs.readFileSync(f)),p=plan.out.find(x=>x.summary.seed===d.site.ecologySeed),gates=[],counts={},controls=[],physical=d.contacts.map(c=>attest(c.actorId,c)).filter(Boolean);
 const note=k=>{counts[k]=(counts[k]??0)+1;};
 for(const start of p.selected){
  if(!start.prep.actual||start.prep.actual.after!==start.prep.after||!start.conservative&&!start.sourceOptions.some(x=>x.conservative))continue;
  const candidates=start.sourceOptions.filter(x=>x.conservative);
  for(const m of d.menus){
   if(m.view.actor!==start.actor||m.view.epoch!==start.epoch||m.view.scene!==start.scene||m.t<start.prep.actual.observed||m.t>start.prep.actual.observed+3600)continue;
   if(m.view.inventory.length!==start.prep.after){note('state-changed');break;}
   const b=d.menuBodies.find(x=>x.actor===start.actor&&x.t===m.t);
   if(!b||!bodyAllows(b.body,b.lifecycle)||!relevantNeeds(b.body).length){note('body-veto');break;}
   const tr=m.trace,base=tr.choices[tr.selected];
   if(tr.selected!==0||tr.selected===tr.sequence||tr.selected===tr.freeHand||!m.actualMatch||m.need!=='understanding'){note('protected-or-not-optional');continue;}
   if(!['inspect_object','strike','grasp','pull'].includes(base.action.type)){note('noncontact-incumbent');continue;}
   const baseObj=m.view.objects.find(o=>o.id===base.action.targetId);
   const needs=relevantNeeds(b.body);
   if(physical.some(r=>r.actor===start.actor&&r.session===start.session&&r.at<m.at&&r.cue===cue(baseObj)&&r.motor===base.action.type&&['material-detached','custody-acquired'].includes(r.effect))){note('known-incumbent');continue;}
   if(d.chainReceipts.some(x=>x.t<m.t&&x.record.actor===start.actor&&x.record.session===start.session&&x.record.sourceCue===cue(baseObj)&&x.record.firstMotor===base.action.type&&needs.some(n=>x.record[n]==='easing'))){note('known-bodily-incumbent');continue;}
   for(const y of candidates){
    const obj=m.view.objects.find(o=>o.id===y.source&&o.count>0&&o.motion==='still');if(!obj){note('source-unavailable');continue;}
    const index=tr.choices.findIndex(c=>c.action?.targetId===y.source&&c.action.type===y.motor);
    if(index<0){note('action-not-offered');continue;}
    if(index===0){note('naturally-selected');continue;}
    if(index===tr.sequence||index===tr.freeHand){note('protected-candidate');continue;}
    const c=tr.choices[index],gap=base.score-c.score;
    if(!(gap>0&&gap<1.5)){note('not-close-alternative');controls.push({actor:start.actor,t:m.t,source:y.source,motor:y.motor,gap});continue;}
    // Existing near-tie threshold unchanged. This is shadow eligibility only.
    gates.push({actor:start.actor,start:start.t,t:m.t,source:y.source,firstMotor:y.motor,base:base.action,candidate:c.action,gap,prep:start.prep.action,priorState:start.held,newState:start.prep.after});
   }
  }
 }
 results.push({seed:d.site.ecologySeed,counts,gates,controls});console.log(d.site.ecologySeed,counts,'gates',gates.length);
}
fs.writeFileSync(process.argv[3],JSON.stringify(results,null,2)+'\n');
