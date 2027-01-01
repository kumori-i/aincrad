import fs from 'node:fs';import a from 'node:assert/strict';import {deriveOwnVisibleContactPhase as derive,CONTACT_PHASE_RULES as R} from './visible-contact-phase.mjs';import {estimateEmpiricalOwnIntervention as estimate,EMPIRICAL_INFORMATION_RULES as E} from './empirical-own-intervention-prior.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},out=[],aggregate={evaluated:0,witnessed:0,old:0,phase:0,categories:{}};const inc=(o,k,event)=>{if(!o[k])o[k]={count:0,witnessed:0};o[k].count++;o[k].witnessed+=event?1:0;};
for(const f of process.argv.slice(3)){const d=JSON.parse(fs.readFileSync(f));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const scopes=[];
 for(const p of d.interventionLive){
  const scope=p.scope,frames=d.frames.filter(x=>x.actor===scope.actor&&x.epoch===scope.epoch&&x.scene===scope.scene),phaseRows=[],rows=p.records.filter(x=>x.horizon===120).map(x=>x.record),forecasts=[];
  const stats={complete:rows.length,evaluated:0,witnessed:0,old:0,phase:0,categories:{},missing:0};
  for(const r of rows){
   const q=d.peerRouteQueries.find(x=>x.actor===scope.actor&&x.t===r.decisionTick),pred=p.predictions.find(x=>x.horizon===120&&x.t===r.decisionTick&&x.action===r.action);ok(q&&pred);eq(q.scope,scope);eq(q.peer.id,r.source);
   const earlierFrames=frames.filter(x=>x.t<r.decisionTick).slice(-R.historyLimit);ok(earlierFrames.length);eq(earlierFrames.at(-1).t,q.prior.t);
   const history=earlierFrames.map(x=>({...scope,t:x.t,source:x.peer?.id??null,awake:x.awake,contact:x.peerLocalContact?.visibility==='radius'||x.peerMotor?.visibility==='pose'?'contact':x.peerMotor?.visibility==='still'?'no-contact':'unknown',authority:false,provenance:'own-visible-contact-sample'}));
   const desc=derive(scope,{...scope,t:r.decisionTick,source:r.source,cadence:15,horizon:120},history,(_,x)=>x);
   const phase=desc.reason==='own-visible-contact-phase'?desc.context:'phase-unavailable';if(phase==='phase-unavailable')stats.missing++;
   const earlier=phaseRows.filter(x=>x.original.recognizedTick<r.decisionTick).slice(-E.historyLimit),prior=earlier.map(x=>x.original),rp=earlier.map(x=>x.phase);
   const x={...scope,t:r.decisionTick,source:r.source,action:r.action,observed:true,context:r.context},phaseContext={coarse:phase,fine:r.context.fine},o=estimate(scope,120,x,prior,(_,v)=>v),z=estimate(scope,120,{...x,context:phaseContext},rp,(_,v)=>v);
   if(o.reason==='empirical-own-comparable-estimate'){
    eq(z.reason,o.reason);eq(o.general,z.general);const y=Number(r.eventOccurred),old=o.coarse.p,alt=z.coarse.p;stats.evaluated++;stats.witnessed+=y;stats.old+=(old-y)**2;stats.phase+=(alt-y)**2;inc(stats.categories,phase,r.eventOccurred);
    forecasts.push({t:r.decisionTick,phase,desc,witnessed:r.eventOccurred,old,phasePrediction:alt,priorContext:z.coarse.count});
   }
   phaseRows.push({original:r,phase:{...r,context:phaseContext}});
  }
  aggregate.evaluated+=stats.evaluated;aggregate.witnessed+=stats.witnessed;aggregate.old+=stats.old;aggregate.phase+=stats.phase;
  for(const [k,v] of Object.entries(stats.categories)){if(!aggregate.categories[k])aggregate.categories[k]={count:0,witnessed:0};aggregate.categories[k].count+=v.count;aggregate.categories[k].witnessed+=v.witnessed;}
  scopes.push({actor:scope.actor,scope,stats,forecasts});
 }
 out.push({seed:d.site.ecologySeed,arm:d.pauseArm??'ordinary-baseline',scopes});
}
aggregate.oldBrier=aggregate.evaluated?aggregate.old/aggregate.evaluated:null;aggregate.phaseBrier=aggregate.evaluated?aggregate.phase/aggregate.evaluated:null;
const report={checks,analysisOnly:true,calibrationOnly:true,authority:false,aggregate,out};fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({checks,aggregate}));
