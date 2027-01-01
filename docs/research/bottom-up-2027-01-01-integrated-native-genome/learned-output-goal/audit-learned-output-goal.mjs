import fs from 'node:fs';import a from 'node:assert/strict';import {ownCustody} from './native-loose-port.mjs';import {formLearnedOutputGoal,queryLearnedOutputGoal} from './learned-output-goal.mjs';import {cue} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=x=>{a.ok(x);checks++;};const result=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path)),results=[];
 for(const {t,goal:g} of d.goals){
  const first=d.procedureOffers.find(o=>o.actor===g.actor&&o.scope.session===g.session&&o.gate.origin.event===g.originEvent),held=d.contacts.map(ownCustody).filter(Boolean).find(r=>r.actor===g.actor&&r.session===g.session&&r.event===g.acquisitionEvent);
  ok(first&&held);const body=d.chainReceipts.map(x=>x.record),scope={actor:g.actor,session:g.session,epoch:g.epoch,scene:g.scene};const derived=formLearnedOutputGoal(scope,first,held,body,t);eq(derived,g,'formation exactly from own earlier paid effects');
  const offers=d.goalOffers.filter(o=>o.gate.goal.acquisitionEvent===g.acquisitionEvent);
  for(const o of offers){
   const m=d.menus.find(m=>m.t===o.t&&m.view.actor===g.actor),b=d.menuBodies.find(x=>x.t===o.t&&x.actor===g.actor);ok(m&&b);
   const item=m.view.objects.find(x=>x.id===g.target&&x.scene===g.scene),observation={...scope,t:o.t,at:o.at,target:g.target,held:m.view.inventory.includes(g.target),cue:cue(item),present:item?.count>0,needs:relevantNeeds(b.body)};
   const hist=d.decisions.filter(x=>x.actor===g.actor&&x.epoch===g.epoch&&x.t<o.t).map(x=>({...scope,t:x.t,at:x.at,target:x.action.targetId,changesTarget:x.action.type!=='inspect_object'}));
   const x=queryLearnedOutputGoal(scope,derived,observation,body,hist);eq(x.authority,false);eq(x.reason,'tentative-own-goal');const p=x.paths.find(p=>p.need===o.gate.need&&p.motor===o.gate.choice.action.type);ok(p);eq(p.support,o.gate.support);
   eq(queryLearnedOutputGoal(scope,derived,{...observation,held:false},body,hist).reason,'current-state-uncertain');eq(queryLearnedOutputGoal(scope,derived,observation,body,hist),x);
   results.push({goal:g,availability:x,at:o.at,t:o.t,selected:o.actual});
  }
 }
 result.push({seed:d.site.ecologySeed,arm:d.goalArm,formations:d.goals.length,queryCount:d.goalOffers.length,results});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,result},null,2)+'\n');console.log(JSON.stringify({checks,result},null,2));
