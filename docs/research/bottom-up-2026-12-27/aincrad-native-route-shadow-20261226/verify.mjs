import a from 'node:assert/strict';import fs from 'node:fs';
import {routeOpportunity,verifyMove} from './route-proof.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const r=p=>JSON.parse(fs.readFileSync(p)),norm=o=>JSON.parse(JSON.stringify(o,(k,v)=>k==='worldId'?'<world>':v));
let checks=0;const test=(s,f)=>{f();checks++;console.log('PASS',s)};
const summary=[];
for(const i of r('panel.json').keys()){
 const j=r('route-'+i+'.json'),b=r(i<2?'../aincrad-native-active-20261225/native-'+i+'.json':'../aincrad-native-fresh-20261225/native-'+(i-2)+'.json');
 test('site '+i+' exact archived native contacts, receipts, state',()=>{for(const k of ['rows','contacts','final','site','seconds'])a.deepEqual(norm(j[k]),norm(b[k]));a.deepEqual(j.proofDiagnostics,[]);});
 const counts={},moveCounts={},learned=[],partial=[],chosen=[];
 test('site '+i+' native option trace and own paid evidence',()=>{
  for(const m of j.menus){
   a.equal(m.at,m.view.elapsed);
   a.ok(m.trace.choices.every((c,i,cs)=>i===0||cs[i-1].score>=c.score));
   a.equal(m.trace.selected,0);
   a.equal(m.alternatives.length,m.trace.choices.filter(c=>c.origin).length);
   for(const x of m.alternatives){
    const c=m.trace.choices[x.index];a.equal(x.source,c.origin.objectId);
    const e=routeOpportunity(m,c,DISCOVERY_RULES.reach);a.equal(x.reason,e.reason);
    counts[x.reason]=(counts[x.reason]??0)+1;
    if(x.reason==='qualifying'){
     a.deepEqual(x.evidence,e.evidence);a.ok(j.accepted.some(r=>r.actor===m.view.actor&&r.event===e.evidence.event&&r.at<m.at));
     learned.push({t:m.t,at:m.at,actor:m.view.actor,source:x.source,verb:e.evidence.verb,prior:e.evidence.target,scoreGap:x.gap,selected:x.index===m.trace.selected&&m.actualMatch&&m.need==='understanding',base:m.trace.choices[0].action,action:c.action,left:x.left});
    }
   }
  }
 });
 test('site '+i+' exact paid approach receipt and visible progress',()=>{
  for(const m of j.moves){
   const o=m.outcome;moveCounts[o.reason]=(moveCounts[o.reason]??0)+1;
   if(m.completion)a.deepEqual(o,verifyMove(m,DISCOVERY_RULES.reach));
   a.notEqual(o.reason,'invalid-receipt');
   const next=j.decisions.find(d=>d.actor===m.entry.view.actor&&d.t>=(m.endTick??Infinity));
   const nextMenu=j.menus.find(d=>d.view.actor===m.entry.view.actor&&d.t>=(m.endTick??Infinity));
   const contact=j.contacts.find(c=>c.actorId===m.entry.view.actor&&c.t>=(m.endTick??Infinity)&&c.request.targetId===m.choice.origin.objectId);
   const more=nextMenu?.alternatives.find(x=>x.source===m.choice.origin.objectId);
   const info={at:m.entry.at,actor:m.entry.view.actor,source:m.choice.origin.objectId,qualification:m.alternative.reason,outcome:o,endAt:m.completion?.end?.at,next:next??null,nextRoute:more??null,nextOptionalAt:nextMenu?.at??null,laterContact:contact?{at:contact.start.elapsed,type:contact.request.type,code:contact.completion.result.code}:null};
   if(o.reason==='partial-arrival')partial.push(info);
   if(m.alternative.reason==='qualifying')chosen.push(info);
  }
 });
 summary.push({i,menus:j.menus.length,withMemory:j.menus.filter(m=>m.records.length).length,accepted:j.accepted.length,counts,moveCounts,learned,partial,chosen});
}
fs.writeFileSync('summary.json',JSON.stringify({checks,summary},null,2)+'\n');
for(const s of summary)console.log(JSON.stringify({...s,learned:s.learned.length,partial:s.partial.length,chosen:s.chosen.length}));
