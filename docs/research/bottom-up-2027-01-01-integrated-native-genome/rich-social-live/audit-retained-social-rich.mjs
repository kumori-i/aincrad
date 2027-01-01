// Apply the existing frozen Dec28 retained-social ledger and native option
// screen unchanged to the naturally richer lives. No gate/TTL retuning.
import fs from 'node:fs';import a from 'node:assert/strict';
import {createTentativeMemory,screenRetained} from './retained-social.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {cue} from './peer-cue.mjs';
const inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;
const all=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),counts={},results=[],admissions=[],ledgers=new Map();
 const m=actor=>{if(!ledgers.has(actor))ledgers.set(actor,createTentativeMemory(actor));return ledgers.get(actor);};
 const bodies=new Map(d.menuBodies.map(x=>[x.actor+':'+x.t,x]));
 const events=[
  ...d.menus.map(x=>({kind:'menu',t:x.t,v:x.view,x:{...x,...bodies.get(x.view.actor+':'+x.t)}})),
  ...d.contacts.map(x=>({kind:'receipt',t:x.endTick,v:x.end,x})),
  ...d.frames.map(x=>({kind:'frame',t:x.t,v:x,x})),
  ...d.hypotheses.map(x=>({kind:'observation',t:x.q.t,v:{actor:x.q.observer,epoch:x.q.epoch,scene:x.q.scene},x}))
 ];
 const order={menu:0,receipt:1,frame:2,observation:3};
 events.sort((a,b)=>a.t-b.t||order[a.kind]-order[b.kind]);
 for(const {kind,t,v,x} of events){
  const l=m(v.actor);l.advance(v,t);
  if(kind==='receipt'){
   const r=l.receipt(x);inc(counts,'receipt:'+(r.ok?r.record.kind:r.reason));
  }else if(kind==='observation'){
   const r=l.observe(x);inc(counts,'observation:'+(r.ok?'retained':r.reason));
   // Separate post-inference validator; actual truth is NEVER passed to the
   // ledger or screen. Preserve ambiguous and incorrect tentative records.
   let validation=null;
   if(r.ok){
    const truths=d.contacts.filter(c=>c.actorId===x.q.peer&&c.endTick>x.q.t-15&&c.endTick<=x.q.t&&c.request.targetId===x.q.source).map(c=>({c,p:classifyTypedOutcome(c.actorId,c)})).filter(({p})=>p.ok&&p.effect==='material-detached'&&p.evidence.successor?.id===x.body.body.id&&cue(p.evidence.successor)===cue(x.body.body));
    if(truths.length===1)validation={event:truths[0].p.eventId,verb:truths[0].c.request.type,correct:truths[0].c.request.type===r.record.verb};
    inc(counts,validation?validation.correct?'validated-observation':'contradicted-observation':'unresolved-observation');
   }
   admissions.push({t,actor:v.actor,...r,validation});
  }else if(kind==='menu'){
   inc(counts,'menus');const qs=l.available(v,t);for(const h of qs){a.ok(h.t<t);checks++;}
   if(qs.length)inc(counts,'menusWithMemory');
   if(!x.actualMatch||x.need!=='understanding')continue;
   const rows=screenRetained(x,qs,DISCOVERY_RULES.reach);
   for(const r of rows){
    a.notEqual(r.target,r.hypothesis.source);a.equal(v.actor,r.hypothesis.actor);a.ok(r.ageSeconds>0&&r.ageSeconds<=60);checks+=3;
    if(r.reason==='qualifying'){a.ok(r.gap>0&&r.gap<1.5);checks++;}
    inc(counts,'screen:'+r.reason);if(r.ageSeconds>12)inc(counts,'longer-than-direct-window');if(!r.sameSourceVisible)inc(counts,'original-source-not-visible');
    results.push({t,actor:v.actor,at:x.at,...r});
   }
  }
 }
 const history=[...ledgers.values()].flatMap(l=>l.log());for(const h of history)inc(counts,'ledger:'+h.reason);
 all.push({seed:d.site.ecologySeed,arm:d.thermalArm,counts,admissions,history,results});
 console.log(JSON.stringify({seed:d.site.ecologySeed,arm:d.thermalArm,counts,qualifying:results.filter(x=>x.reason==='qualifying').length}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,all},null,2)+'\n');
