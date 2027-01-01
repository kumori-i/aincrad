// Chronological offline use of own native visible samples. Choice candidates
// come only from actual native menus, not synthesized routes. Future paid
// completions and exposure records are examined solely to score forecasts.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createOwnPlaceSensoryRecurrence} from './own-place-sensory-recurrence.mjs';
const K=['actor','session','epoch','scene'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),scopeKey=JSON.stringify,hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1;
const horizon=Number(process.argv[3]);a.ok([120,300].includes(horizon));const cfg={cellSize:200,cadenceTicks:15,windowTicks:horizon};let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++};
const bodySafe=b=>b&&b.overall==='settled'&&['content','peckish'].includes(b.hunger)&&b.thirst==='quenched'&&['steady','waning'].includes(b.energy)&&b.thermal==='comfortable'&&['easy breathing','breathing hard'].includes(b.stamina)&&['fresh','tired'].includes(b.fatigue)&&['alert','drowsy'].includes(b.sleepiness)&&b.pain==='none'&&b.sleep==='awake';
const out=[];
for(const f of process.argv.slice(4)){
 const d=JSON.parse(fs.readFileSync(f));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const sessions=new Map(),bodies=new Map(d.menuBodies.map(x=>[scopeKey([x.actor,x.t]),x]));
 for(const {actorId,row} of d.rows){if(!row?.token||row.token.actor!==actorId)continue;const k=scopeKey([actorId,row.token.epoch]),s=sessions.get(k)??new Set();s.add(row.token.session);sessions.set(k,s);}
 const actors=[];
 for(const actor of [...new Set(d.frames.map(x=>x.actor))]){
  const frames=d.frames.filter(x=>x.actor===actor),menus=d.menus.filter(x=>x.view.actor===actor),moves=d.moves.filter(x=>x.entry.view.actor===actor),slots=new Map(),completed=[],entryForecasts=[],menuForecasts=[],counts={};
  const scopeFor=x=>{const ss=sessions.get(scopeKey([actor,x.epoch]));return ss?.size===1?{actor,session:[...ss][0],epoch:x.epoch,scene:x.scene}:null;};
  const slotFor=s=>{const k=scopeKey(s);if(!slots.has(k)){let current=null;const memory=createOwnPlaceSensoryRecurrence(s,cfg,(_,x)=>current===x?x:null);slots.set(k,{s,memory,prev:null,entry:null,receive(x){current=x;try{return memory.receive(x);}finally{current=null;}}});}return slots.get(k);};
  const events=[...frames.map(x=>({kind:'frame',t:x.t,x})),...menus.map(x=>({kind:'menu',t:x.t,x}))].sort((a,b)=>a.t-b.t||(a.kind==='menu'?-1:1));
  for(const e of events){
   if(e.kind==='frame'){
    const z=e.x,s=scopeFor(z);if(!s){inc(counts,'unresolved-frame-scope');continue;}const m=slotFor(s),x={...s,t:z.t,position:z.position,awake:z.awake,observedSourceVisible:!!z.peer?.id,provenance:'own-visible-place-sample',authority:false};
    const prev=m.prev,cell=m.memory.cell(z.position),newCell=!prev||m.memory.cell(prev.position)!==cell;
    if(newCell){inc(counts,'own-observed-place-entries');m.entry=null;if(prev&&prev.awake&&z.awake&&!prev.observedSourceVisible&&!x.observedSourceVisible&&z.t-prev.t===cfg.cadenceTicks){
     const v=m.memory.predict({...s,t:z.t,position:prev.position,target:z.position,entrySourceVisible:false});eq(v.authority,false);inc(counts,'same-scope-absent-entry');if(v.reason==='own-place-sensory-estimate'){m.entry={scope:s,t:z.t,cell,forecast:v};inc(counts,'supported-absent-entry');}
    }}
    const accepted=m.receive(x);eq(accepted.authority,false);if(accepted.reason==='retained-own-completed-place-exposure'){const r=accepted.record;completed.push(r);inc(counts,'completed-exposure');if(r.eventOccurred)inc(counts,'witnessed-exposure');if(!r.entrySourceVisible){inc(counts,'completed-absent-entry');if(r.eventOccurred)inc(counts,'actual-reappearance-in-cell');}
     if(m.entry&&m.entry.t===r.entryTick&&m.entry.cell===r.cell){entryForecasts.push({...m.entry,result:r.eventOccurred,recognizedTick:r.recognizedTick});m.entry=null;}
    }
    m.prev=x;
   }else{
    const x=e.x,s=scopeFor(x.view);if(!s||!x.actualMatch||x.need!=='understanding'){inc(counts,'noncomparable-menu');continue;}const m=slotFor(s),prev=m.prev;if(!prev||!prev.awake||prev.observedSourceVisible||!same(prev.position,x.view.position)||x.t<=prev.t||x.t-prev.t>cfg.cadenceTicks){inc(counts,'menu-unavailable-or-currently-visible');continue;}
    inc(counts,'optional-absent-peer-menus');const b=bodies.get(scopeKey([actor,x.t]));ok(b);const safe=b.lifecycle==='AWAKE'&&bodySafe(b.body),rankClear=x.trace.selected===0;const candidates=[];
    for(const [index,c] of x.trace.choices.entries()){if(c.action?.type!=='move'||!point(c.action.target)||m.memory.cell(c.action.target)===m.memory.cell(x.view.position))continue;
     inc(counts,'existing-distinct-cell-move-options');const v=m.memory.predict({...s,t:x.t,position:x.view.position,target:c.action.target,entrySourceVisible:false});eq(v.authority,false);
     if(v.reason!=='own-place-sensory-estimate')continue;inc(counts,'supported-existing-move-options');if(v.conditioned.witnessed>0){inc(counts,'prior-positive-encounter-options');if(safe&&rankClear)inc(counts,'body-safe-unmodified-rank-positive-options');}
     candidates.push({index,action:c.action,score:c.score,forecast:v,selected:index===x.trace.selected});
    }
    if(candidates.length){menuForecasts.push({scope:s,t:x.t,bodySafe:safe,rankClear,actual:x.actual,base:x.trace.choices[0]?.action,candidates});}
   }
  }
  const scoredMoves=[];
  for(const q of menuForecasts){const c=q.candidates.find(x=>x.selected&&same(x.action,q.actual));if(!c)continue;const r=moves.find(x=>x.entry.t===q.t&&same(x.choice.action,c.action));if(!r){inc(counts,'selected-supported-no-move-receipt');continue;}if(r.completion?.result?.code!=='ARRIVED'||!(r.completion.result.durationSeconds>0)||!point(r.end?.position)||!Number.isSafeInteger(r.endTick)){inc(counts,'selected-supported-no-paid-arrival');continue;}
   const slot=slots.get(scopeKey(q.scope));if(slot.memory.cell(r.end.position)!==c.forecast.cell){inc(counts,'selected-paid-arrival-different-cell');continue;}
   const visit=completed.find(x=>same(Object.fromEntries(K.map(k=>[k,x[k]])),q.scope)&&x.cell===c.forecast.cell&&x.entryTick>q.t&&x.entryTick<=r.endTick+cfg.cadenceTicks&&x.recognizedTick>=r.endTick&&x.entrySourceVisible===false);if(!visit){inc(counts,'selected-paid-arrival-no-comparable-exposure');continue;}
   scoredMoves.push({t:q.t,action:c.action,forecast:c.forecast,arrivalTick:r.endTick,result:visit.eventOccurred,recognizedTick:visit.recognizedTick,entryTick:visit.entryTick});
  }
  function scores(rows){const n=rows.length,y=rows.filter(x=>x.result).length,errors={conditioned:0,general:0,noWitness:y};for(const x of rows){const z=Number(x.result);errors.conditioned+=(x.forecast.conditioned.p-z)**2;errors.general+=(x.forecast.general.p-z)**2;}return {n,witnessed:y,brier:Object.fromEntries(Object.entries(errors).map(([k,v])=>[k,n?v/n:null]))};}
  const slotStats=[...slots.values()].map(x=>({scope:x.s,stats:x.memory.inspect().counts,retained:x.memory.inspect().history.length}));actors.push({actor,counts,entryScores:scores(entryForecasts),moveScores:scores(scoredMoves),slotStats,completedHash:hash(completed),entryForecasts,menuForecasts,scoredMoves});
 }
 out.push({seed:d.site.ecologySeed,seconds:d.plannedSeconds,arm:d.pauseArm??'ordinary-baseline',actors});
}
const result={checks,authority:false,analysisOnly:true,config:cfg,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,seconds:x.seconds,actors:x.actors.map(y=>({actor:y.actor,counts:y.counts,entryScores:y.entryScores,moveScores:y.moveScores}))}))}));
