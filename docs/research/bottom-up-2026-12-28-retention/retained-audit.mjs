import fs from 'node:fs';
import a from 'node:assert/strict';
import {createTentativeMemory,screenRetained} from './retained-social.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
import {validateNativeEvidence} from './native-evidence.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),sum=(obj,k)=>obj[k]=(obj[k]??0)+1;
const output=[];
for(const i of read('panel.json').keys()){
 const j=read('shadow-'+i+'.json'),counts={},results=[],receiptResults=[],admissions=[],ledgers=new Map();
 const m=actor=>{if(!ledgers.has(actor))ledgers.set(actor,createTentativeMemory(actor));return ledgers.get(actor)};
 const events=[
  ...j.menus.map((x,i)=>({kind:'menu',t:x.t,v:x.view,x:{...x,...j.menuBodies[i]}})),
  ...j.contacts.map(x=>({kind:'receipt',t:x.endTick,v:x.end,x})),
  ...j.frames.map(x=>({kind:'frame',t:x.t,v:x,x})),
  ...j.hypotheses.map(x=>({kind:'observation',t:x.q.t,v:{actor:x.q.observer,epoch:x.q.epoch,scene:x.q.scene},x}))
 ];
 const order={menu:0,receipt:1,frame:2,observation:3};
 events.sort((a,b)=>a.t-b.t||order[a.kind]-order[b.kind]);
 for(const {kind,t,v,x} of events){
  const l=m(v.actor);l.advance(v,t);
  if(kind==='receipt'){
   const r=l.receipt(x);receiptResults.push({t,actor:v.actor,ok:r.ok,reason:r.ok?r.record.kind:r.reason,event:x.completion.eventId});sum(counts,'receipt:'+receiptResults.at(-1).reason);
  }
  if(kind==='observation'){
   const r=l.observe(x);admissions.push({t,actor:v.actor,...r});sum(counts,'observation:'+(r.ok?'retained':r.reason));
   // Independent evaluation only, never passed to memory: match the exact
   // peer detachment by receipt, body and source. 
   if(r.ok){const truth=j.contacts.filter(c=>c.actorId===x.q.peer&&c.endTick>x.q.t-15&&c.endTick<=x.q.t&&c.request.targetId===x.q.source).map(c=>validateNativeEvidence(c.actorId,c)).filter(p=>p.ok&&p.successor===x.body.body.id);
    a.equal(truth.length,1);a.equal(truth[0].request.type,r.record.verb);}
  }
  if(kind==='menu'){
   a.equal(x.view.actor,x.actor);a.equal(x.t,t);sum(counts,'menus');
   const qs=l.available(v,t);for(const h of qs)a.ok(h.t<t);
   if(qs.length)sum(counts,'menusWithMemory');
   if(!x.actualMatch||x.need!=='understanding'){sum(counts,'menu:non-native-match');continue;}
   const rows=screenRetained(x,qs,DISCOVERY_RULES.reach);
   for(const r of rows){sum(counts,'screen:'+r.reason);
    if(r.ageSeconds>12)sum(counts,'longer-than-direct-window');
    if(!r.sameSourceVisible)sum(counts,'original-source-not-visible');
    results.push({t,actor:v.actor,at:x.at,...r});
   }
  }
 }
 const history=[...ledgers.values()].flatMap(l=>l.log());for(const h of history)sum(counts,'ledger:'+h.reason);
 for(const r of results){a.notEqual(r.target,r.hypothesis.source);a.equal(r.actor,r.hypothesis.actor);a.ok(r.ageSeconds>0&&r.ageSeconds<=60);if(r.reason==='qualifying')a.ok(r.gap>0&&r.gap<1.5);}
 output.push({i,counts,admissions,history,results,receiptResults});
 console.log('site',i,counts);
}
const totals={};for(const x of output)for(const [k,v] of Object.entries(x.counts))totals[k]=(totals[k]??0)+v;
const distinct=output.flatMap(x=>x.results.map(r=>({...r,i:x.i})));const dedup=rows=>new Set(rows.map(r=>[r.i,r.actor,r.hypothesis.cue,r.target].join('|'))).size;
const summary={totals,uniqueActorTargetCue:dedup(distinct),uniqueQualified:dedup(distinct.filter(r=>r.reason==='qualifying')),qualified:distinct.filter(r=>r.reason==='qualifying'),sites:output.map(x=>({i:x.i,counts:x.counts,admissions:x.admissions,history:x.history,results:x.results}))};
fs.writeFileSync('retained-summary.json',JSON.stringify(summary,null,2)+'\n');console.log('totals',totals,'unique',summary.uniqueActorTargetCue,'qualified',summary.uniqueQualified);
