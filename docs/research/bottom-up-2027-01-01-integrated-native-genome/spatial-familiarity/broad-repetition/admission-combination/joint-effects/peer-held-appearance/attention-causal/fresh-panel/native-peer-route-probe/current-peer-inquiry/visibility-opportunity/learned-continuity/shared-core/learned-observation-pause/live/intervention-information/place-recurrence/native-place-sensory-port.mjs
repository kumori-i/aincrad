// Observational native adaptor. Only own personally visible frames and
// already selected optional native menus cross into private memory.
import {createOwnPlaceSensoryRecurrence} from './own-place-sensory-recurrence.mjs';
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),K=['actor','epoch','scene'],matches=(s,x)=>x&&K.every(k=>s[k]===x[k]),bodySafe=b=>b&&b.overall==='settled'&&['content','peckish'].includes(b.hunger)&&b.thirst==='quenched'&&['steady','waning'].includes(b.energy)&&b.thermal==='comfortable'&&['easy breathing','breathing hard'].includes(b.stamina)&&['fresh','tired'].includes(b.fatigue)&&['alert','drowsy'].includes(b.sleepiness)&&b.pain==='none'&&b.sleep==='awake';
export function createNativePlaceSensoryPort(scope,cfg){
 const s=Object.freeze({...scope});let current=null,prev=null,entry=null,closed=false;const memory=createOwnPlaceSensoryRecurrence(s,cfg,(_,x)=>current===x?x:null),completed=[],entryForecasts=[],menuForecasts=[],counts={};
 const inc=k=>counts[k]=(counts[k]??0)+1;
 function frame(z){
  if(closed||!matches(s,z))return;
  const x={...s,t:z.t,position:z.position,awake:z.awake,observedSourceVisible:!!z.peer?.id,provenance:'own-visible-place-sample',authority:false},cell=memory.cell(x.position),newCell=!prev||memory.cell(prev.position)!==cell;
  if(newCell){inc('own-observed-place-entries');entry=null;if(prev&&prev.awake&&x.awake&&!prev.observedSourceVisible&&!x.observedSourceVisible&&x.t-prev.t===cfg.cadenceTicks){const v=memory.predict({...s,t:x.t,position:prev.position,target:x.position,entrySourceVisible:false});inc('same-scope-absent-entry');if(v.reason==='own-place-sensory-estimate'){entry={scope:s,t:x.t,cell,forecast:v};inc('supported-absent-entry');}}}
  current=x;const r=memory.receive(x);current=null;
  if(r.reason==='retained-own-completed-place-exposure'){completed.push(r.record);inc('completed-exposure');if(r.record.eventOccurred)inc('witnessed-exposure');if(!r.record.entrySourceVisible){inc('completed-absent-entry');if(r.record.eventOccurred)inc('actual-reappearance-in-cell');}
   if(entry&&entry.t===r.record.entryTick&&entry.cell===r.record.cell){entryForecasts.push({...entry,result:r.record.eventOccurred,recognizedTick:r.record.recognizedTick});entry=null;}
  }
  prev=x;
 }
 function menu(m,b){
  if(closed||!matches(s,m.view)||!m.actualMatch||m.need!=='understanding'){inc('noncomparable-menu');return;}
  if(!prev||!prev.awake||prev.observedSourceVisible||!same(prev.position,m.view.position)||m.t<=prev.t||m.t-prev.t>cfg.cadenceTicks){inc('menu-unavailable-or-currently-visible');return;}
  inc('optional-absent-peer-menus');const safe=b?.lifecycle==='AWAKE'&&bodySafe(b.body),rankClear=m.trace.selected===0,candidates=[];
  for(const [index,c] of m.trace.choices.entries()){
   if(c.action?.type!=='move'||!point(c.action.target)||memory.cell(c.action.target)===memory.cell(m.view.position))continue;
   inc('existing-distinct-cell-move-options');const v=memory.predict({...s,t:m.t,position:m.view.position,target:c.action.target,entrySourceVisible:false});
   if(v.reason!=='own-place-sensory-estimate')continue;
   inc('supported-existing-move-options');if(v.conditioned.witnessed>0){inc('prior-positive-encounter-options');if(safe&&rankClear)inc('body-safe-unmodified-rank-positive-options');}
   candidates.push({index,action:c.action,score:c.score,forecast:v,selected:index===m.trace.selected});
  }
  if(candidates.length)menuForecasts.push({scope:s,t:m.t,bodySafe:safe,rankClear,actual:m.actual,base:m.trace.choices[0]?.action,candidates});
 }
 return Object.freeze({frame,menu,finish:()=>structuredClone({scope:s,completed,entryForecasts,menuForecasts,counts,memoryStats:memory.inspect().counts}),close(){closed=true;memory.close();}});
}
