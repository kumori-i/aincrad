// Read-only world adapter over separately audited own paid exposure episodes.
// No live policy and no private peer truth. Complete exact observer windows
// only; unknown or truncated windows stay outside the denominator.
import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnInformationExposureMemory} from './own-information-exposure-memory.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=JSON.stringify;let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},results=[];
for(const path of process.argv.slice(3)){
 const data=JSON.parse(fs.readFileSync(path));eq(data.authority,false);eq(data.analysisOnly,true);
 for(const run of data.out){
  const slots=new Map(),counts={complete:0,incompleteOrUnpaid:0,witnessed:0,prospectiveSource:0,prospectiveContext:0,sourceBrier:null,contextBrier:null,sourceNeutralBrier:null,contextNeutralBrier:null},predictions=[];
  let sourceError=0,sourceNeutral=0,contextError=0,contextNeutral=0;
  const episodes=run.episodes.filter(z=>{if(z.receipt.reason==='paid-movement'&&z.exposure?.completeAwakeWindow)return true;counts.incompleteOrUnpaid++;return false;});
  const timeline=[];
  for(const z of episodes){
   ok(Number.isFinite(z.receipt.distance)&&z.receipt.distance>0);eq(z.exposure.actualFrames,120);eq(z.exposure.expectedFrames,120);eq(z.exposure.truncatedByNextPaidApproach,false);
   const s={actor:z.actor,session:z.session,epoch:z.epoch,scene:z.scene},source=z.peer,context='native-currently-observed-source',windowTicks=1800,recognizedTick=z.receipt.endTick+windowTicks;
   const events=z.exposure.observedChangeWindows.map(w=>{ok(w.uncertain&&w.types.length&&w.t>=z.receipt.endTick&&w.t<recognizedTick);return {...s,source,id:key([z.actor,z.session,z.epoch,z.scene,z.peer,w.t]),t:w.t,provenance:'personally-witnessed-change',uncertain:true,authority:false};});
   const r={...s,source,context,id:key([z.actor,z.session,z.epoch,z.receipt.event]),decisionTick:z.t,endTick:z.receipt.endTick,recognizedTick,windowTicks,paidSeconds:z.receipt.duration,workUnits:z.receipt.distance,windowComplete:true,visibility:z.exposure.observedPeerFrames>0?'some-visible':'not-visible',observed:events,provenance:'own-paid-information-exposure',authority:false};
   counts.complete++;if(events.length)counts.witnessed++;
   const k=key(s);if(!slots.has(k)){let permit=null;const memory=createOwnInformationExposureMemory(s,(_,x)=>permit?.trial===x?x:null,(_,x)=>permit?.trial.observed.find(w=>same(w,x))??null);slots.set(k,{memory,record(r){permit={trial:r};try{return memory.receive(r);}finally{permit=null;}}});}
   timeline.push({t:r.decisionTick,kind:'query',k,r},{t:r.recognizedTick,kind:'receive',k,r});
  }
  timeline.sort((a,b)=>a.t-b.t||(a.kind===b.kind?a.k.localeCompare(b.k)||a.r.id.localeCompare(b.r.id):a.kind==='query'?-1:1));
  for(const e of timeline){const slot=slots.get(e.k),r=e.r,actual=r.observed.length?1:0;
   if(e.kind==='query'){const q={...JSON.parse(e.k),source:r.source,context:r.context,windowTicks:r.windowTicks,t:e.t},p=slot.memory.recall(q);eq(p.authority,false);
    const source=p.source?.probability??null,context=p.context?.probability??null;
    if(source!==null){counts.prospectiveSource++;sourceError+=(source-actual)**2;sourceNeutral+=(.5-actual)**2;}
    if(context!==null){counts.prospectiveContext++;contextError+=(context-actual)**2;contextNeutral+=(.5-actual)**2;}
    predictions.push({actor:r.actor,source:r.source,decisionTick:r.decisionTick,sourceProbability:source,contextProbability:context,observedLater:actual,authority:false});
   }else{const z=slot.record(r);eq(z.reason,'retained-own-exposure');eq(z.authority,false);}
  }
  if(counts.prospectiveSource){counts.sourceBrier=sourceError/counts.prospectiveSource;counts.sourceNeutralBrier=sourceNeutral/counts.prospectiveSource;}
  if(counts.prospectiveContext){counts.contextBrier=contextError/counts.prospectiveContext;counts.contextNeutralBrier=contextNeutral/counts.prospectiveContext;}
  results.push({seed:run.seed,arm:run.arm,counts,predictions,memories:[...slots.values()].map(x=>x.memory.inspect())});
 }
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,results},null,2)+'\n');console.log(JSON.stringify({checks,results:results.map(x=>({seed:x.seed,arm:x.arm,counts:x.counts}))}));
