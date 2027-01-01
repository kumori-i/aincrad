// Passive prospective audit. World body capacity is a host primitive; no material
// identifier, nutritional property, or outcome of a later action is a gate input.
import fs from 'node:fs';import a from 'node:assert/strict';import {cue} from './peer-cue.mjs';import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const ownCue=r=>r.outputCue,miss=r=>r.hunger==='unchanged'&&r.energy==='unchanged';
const relief=r=>r.hunger==='easing'||r.energy==='easing';
function gate(m,b,bodyRows,seen){
 const no=reason=>({reason});if(!b||!['hungry','faint with hunger'].includes(b.hunger)||b.thirst!=='quenched'||b.pain!=='none')return no('body-not-matched');
 if(m.view.inventory.length!==DISCOVERY_RULES.capacity)return no('capacity-not-full');
 const base=m.trace.choices[m.trace.selected];if(m.trace.selected!==0||m.trace.selected===m.trace.sequence||m.trace.selected===m.trace.freeHand||base.action.type!=='strike'||!seen.has(base.action.targetId))return no('no-previously-inspected-optional-contact');
 const target=m.view.objects.find(o=>o.id===base.action.targetId&&o.scene===m.view.scene&&o.count>0&&o.motion==='still');
 if(!target||m.view.inventory.includes(target.id)||!cue(target))return no('no-visible-local-unknown');
 if(bodyRows.some(r=>ownCue(r)===cue(target)||r.sourceCue===cue(target)))return no('already-experienced-source-or-output-cue');
 const held=[];for(const id of m.view.inventory){const o=m.view.objects.find(x=>x.id===id);if(!o||!cue(o))return no('unknown-held-cue');const history=bodyRows.filter(r=>ownCue(r)===cue(o)),ids=new Set(history.filter(miss).map(r=>r.outputTarget));if(ids.size<2||history.some(relief))return no('not-confirmed-need-mismatch');held.push({id,cue:cue(o),evidence:history.filter(miss).map(r=>({target:r.outputTarget,at:r.recognizedAt,recognitionEvent:r.recognitionEvent,effect:r.effect}))});}
 const options=m.trace.choices.map((x,index)=>({index,...x})).filter(x=>x.index!==m.trace.freeHand&&x.index!==m.trace.sequence&&x.action.type==='release'&&held.some(h=>h.id===x.action.targetId));if(!options.length)return no('no-released-capacity-option');
 options.sort((a,b)=>b.score-a.score||a.index-b.index);return {reason:'eligible',target:{id:target.id,cue:cue(target)},release:options[0],base,held};
}
const results=[];
for(const name of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(name)),bodies=new Map(d.menuBodies.map(x=>[`${x.actor}/${x.t}`,x.body])),counts={},gates=[],scopes=new Map(),seenByActor=new Map();
 for(const m of d.menus){const k=`${m.view.actor}/${m.view.epoch}/${m.view.scene}`,b=bodies.get(`${m.view.actor}/${m.t}`);if(!seenByActor.has(k))seenByActor.set(k,new Set());const seen=seenByActor.get(k);const history=d.chainReceipts.filter(x=>x.t<m.t&&x.record.actor===m.view.actor&&x.record.epoch===m.view.epoch&&x.record.scene===m.view.scene&&x.record.recognizedAt<m.at).map(x=>x.record);const z=gate(m,b,history,seen);counts[z.reason]=(counts[z.reason]??0)+1;if(z.reason==='eligible')gates.push({actor:m.view.actor,t:m.t,at:m.at,body:b, ...z});
 if(m.actual.type==='inspect_object'){
  // Only completed paid inspection before the later menu counts.
  const next=d.menus.find(x=>x.view.actor===m.view.actor&&x.t>m.t);const eligible=next?d.rows.filter(x=>x.actorId===m.view.actor&&x.t>=m.t&&x.t<next.t&&x.row.kind==='completion'&&x.row.token.actor===m.view.actor&&x.row.token.epoch===m.view.epoch&&x.row.request?.type==='inspect_object'&&x.row.request.targetId===m.actual.targetId&&x.row.result?.ok&&x.row.result.code==='OBJECT_OBSERVED'&&x.row.result.durationSeconds>0&&x.row.end.scene===m.view.scene):[];if(eligible.length===1)seen.add(m.actual.targetId);
 }
 }
 const r={seed:d.site.ecologySeed,seconds:d.seconds,counts,gates};results.push(r);console.log(JSON.stringify({seed:r.seed,counts,gates:gates.map(x=>({actor:x.actor,t:x.t,at:x.at,target:x.target,release:x.release.action}))}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({study:'observational prospective need-specific capacity bottlenecks; no active action',results},null,2)+'\n');
