import fs from 'node:fs';import a from 'node:assert/strict';import {formTentativeObservedSourceGoal} from './tentative-observed-source-goal.mjs';
const cue=o=>o?.appearance&&JSON.stringify([o.appearance.shape,o.appearance.color,o.appearance.texture]),proof=JSON.parse(fs.readFileSync(process.argv[3])),all=[];let checks=0;const ok=x=>{a.ok(x);checks++;};
for(const [i,file] of process.argv.slice(4).entries()){
 const d=JSON.parse(fs.readFileSync(file)),p=proof.lives[i];ok(p.seed===d.site.ecologySeed);
 const observations=p.observed.map(x=>x.r),effects=d.chainReceipts.map(x=>x.record).map(r=>({actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene,event:String(r.recognitionEvent),at:r.recognizedAt,target:r.outputTarget,cue:r.outputCue,eases:['hunger','energy','thirst'].filter(k=>r[k]==='easing'),adverse:r.effect==='discomfort'||r.pain!=='none'||r.effect!=='sustained'})),counts={},rows=[];
 for(const m of d.menus){const sc=d.heldGestureLive.find(x=>x.scope.actor===m.view.actor&&x.scope.epoch===m.view.epoch)?.scope,b=d.menuBodies.find(x=>x.actor===m.view.actor&&x.t===m.t);if(!sc||!b)continue;const s={...sc,scene:m.view.scene};
  const needs=[];if(['waning','low','depleted'].includes(b.body.energy))needs.push('energy');if(b.body.hunger!=='content')needs.push('hunger');if(b.body.thirst!=='quenched')needs.push('thirst');
  const ownGoal=d.goalSnapshots.find(x=>x.actor===s.actor&&x.t===m.t&&x.phase==='decision'),protectedOwnGoal=!!ownGoal?.run||m.trace.sequence===0||m.trace.freeHand===0||['urgent','distressed'].includes(b.body.overall);
  for(const o of m.view.objects){if(o.scene!==s.scene||o.count<=0||!cue(o)||m.view.inventory.includes(o.id))continue;const detail=o.appearance.details??null,knownOwnSource=d.sourceReceipts.some(r=>r.actor===s.actor&&r.record.session===s.session&&r.record.epoch===s.epoch&&r.record.scene===s.scene&&r.record.completedAt<m.at&&r.record.sourceCue===cue(o)&&r.record.detail===detail);
   const matching=observations.filter(x=>x.actor===s.actor&&x.session===s.session&&x.epoch===s.epoch&&x.scene===s.scene&&x.at<m.at&&x.sourceCue===cue(o)&&x.detail===detail&&(x.source===o.id||detail!==null));if(!matching.length)continue;const w=matching.at(-1);
   const q={...s,source:o.id,sourceCue:cue(o),detail,present:true,at:m.at,knownOwnSource,protectedOwnGoal,needs},z=formTentativeObservedSourceGoal(s,q,w,effects);counts[z.reason]=(counts[z.reason]??0)+1;if(z.goal){ok(z.goal.observedEvent===w.event);rows.push({actor:s.actor,t:m.t,at:m.at,goal:z.goal});}
  }
 }
 const r={seed:d.site.ecologySeed,mosaic:d.mosaicArm??'ordinary',menus:d.menus.length,observedRelations:observations.length,counts,goalQueries:rows.length,distinctGoals:new Set(rows.map(x=>x.actor+':'+x.goal.source)).size,rows};all.push(r);console.log(JSON.stringify({...r,rows:undefined}));
}
const total={checks,lives:all.length,goalQueries:all.reduce((s,x)=>s+x.goalQueries,0),distinctGoals:all.reduce((s,x)=>s+x.distinctGoals,0)};fs.writeFileSync(process.argv[2],JSON.stringify({total,lives:all},null,2)+'\n');console.log(JSON.stringify(total));
