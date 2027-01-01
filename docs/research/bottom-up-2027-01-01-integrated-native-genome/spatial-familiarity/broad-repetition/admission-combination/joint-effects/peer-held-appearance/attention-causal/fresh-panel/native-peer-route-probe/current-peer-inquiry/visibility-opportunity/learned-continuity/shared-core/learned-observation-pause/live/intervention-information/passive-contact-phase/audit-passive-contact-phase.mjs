import fs from 'node:fs';import a from 'node:assert/strict';
import {deriveOwnVisibleContactPhase as derive,CONTACT_PHASE_RULES as P} from './visible-contact-phase.mjs';
import {createOwnObservedWindowPredictor as make} from './own-observed-window-predictor.mjs';
import {assessLearnedObservationPause as gate} from './learned-observation-pause.mjs';
let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),inc=(o,k)=>o[k]=(o[k]??0)+1,h=300,cadence=15;
const out=[],keys=['general','oldCoarse','newCoarse','noWitness'],aggregate={n:0,witnessed:0,errors:Object.fromEntries(keys.map(k=>[k,0])),pairs:0,order:Object.fromEntries(keys.map(k=>[k,0])),phaseOnly:0,oldOnly:0,both:0};
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const scopes=[];
 for(const p of d.observedChangeLive){
  const scope=p.scope,frames=d.frames.filter(x=>x.actor===scope.actor&&x.epoch===scope.epoch&&x.scene===scope.scene),queries=p.queries,training=p.training,forecasts=[],opportunities=[],counts={};let current=null,i=0;
  const mem=make(scope,h,(_,v)=>current===v?v:null);
  const phaseAt=(t,source,oldContext)=>{
   const prior=frames.filter(x=>x.t<t).slice(-P.historyLimit),samples=prior.map(x=>({...scope,t:x.t,source:x.peer?.id??null,awake:x.awake,contact:x.peerLocalContact?.visibility==='radius'||x.peerMotor?.visibility==='pose'?'contact':x.peerMotor?.visibility==='still'?'no-contact':'unknown',authority:false,provenance:'own-visible-contact-sample'}));
   const z=derive(scope,{...scope,t,source,cadence,horizon:h},samples,(_,x)=>x);
   return {context:{coarse:z.reason==='own-visible-contact-phase'?z.context:'phase-unavailable',fine:oldContext.fine},desc:z,last:prior.at(-1)};
  };
  for(const v of queries){
   while(i<training.length&&training[i].recognizedTick<v.t){const r=training[i++],phase=phaseAt(r.startTick+1,r.source,r.context);ok(phase.last?.t===r.startTick);const z={...r,context:phase.context};current=z;eq(mem.receive(z).reason,'retained-own-observed-window');current=null;}
   const q=d.peerRouteQueries.find(x=>x.actor===scope.actor&&x.t===v.t);ok(q);eq(q.scope,scope);
   const phase=phaseAt(v.t,q.peer.id,v.context);eq(phase.last?.t,q.prior.t);const x=mem.predict({...scope,source:q.peer.id,t:v.t,observed:true,context:phase.context});
   eq(x.authority,false);if(v.prediction.reason!=='own-observed-window-estimate'){eq(x.reason,v.prediction.reason);inc(counts,'no-prior');continue;}
   eq(x.reason,'own-observed-window-estimate');eq(x.general,v.prediction.general);const future=frames.filter(z=>z.t>v.t&&z.t<=v.t+h);
   if(future.length!==20||future[0].t-v.t>cadence||!future.every((z,j)=>z.awake&&(!j||z.t-future[j-1].t===cadence))){inc(counts,'censored-query');continue;}
   const witnessed=p.witnesses.some(w=>w.source===q.peer.id&&w.begin>=v.t&&w.end<=v.t+h),y=Number(witnessed),pred={general:x.general.p,oldCoarse:v.prediction.coarse.p,newCoarse:x.coarse.p,noWitness:0};
   aggregate.n++;aggregate.witnessed+=y;for(const k of keys)aggregate.errors[k]+=(pred[k]-y)**2;
   const r={t:v.t,actor:scope.actor,phase:phase.context.coarse,oldContext:v.context,forecast:pred,witnessed,priorCounts:{general:x.general.count,old:v.prediction.coarse.count,phase:x.coarse.count}};forecasts.push(r);inc(counts,'evaluated');
   const m=d.menus.find(z=>z.view.actor===scope.actor&&z.t===v.t);if(!m||!m.actualMatch||!same(q.base.action,m.actual)||m.need!=='understanding'){inc(counts,'preserve-native-choice-mismatch');continue;}
   const target=q.base.action.targetId??q.base.origin?.objectId??null,known=!!target&&m.records.some(z=>z.actor===q.actor&&z.session===q.scope.session&&z.epoch===q.scope.epoch&&z.at<q.at&&z.target===target&&z.kind==='change'&&(q.base.action.type==='move'||z.verb===q.base.action.type));
   function assess(p,contextCount){const g={t:v.t,horizonSeconds:5,general:x.general.p,conditioned:p,generalCount:x.general.count,contextCount,authority:false};return gate(scope,{actor:q.actor,scope:q.scope,t:q.t,optional:true,protected:q.protected,currentKnownUseful:known,visible:!!q.peer?.id,lifecycle:q.lifecycle,body:q.body,base:q.base,forecast:g},(_,z)=>z===g?g:null);}
   const old=assess(v.prediction.coarse.p,v.prediction.coarse.count),next=assess(x.coarse.p,x.coarse.count),o=old.reason==='eligible-observation-pause',n=next.reason==='eligible-observation-pause';
   if(o&&n){aggregate.both++;inc(counts,'both-gate');}else if(o){aggregate.oldOnly++;inc(counts,'old-only-gate');}else if(n){aggregate.phaseOnly++;inc(counts,'phase-only-gate');}
   if(o||n)opportunities.push({...r,scope,at:q.at,old,next,ordinaryActual:m.actual});
  }
  const yes=forecasts.filter(x=>x.witnessed),no=forecasts.filter(x=>!x.witnessed);for(const a0 of yes)for(const b0 of no){aggregate.pairs++;for(const k of keys)aggregate.order[k]+=a0.forecast[k]>b0.forecast[k]?1:a0.forecast[k]===b0.forecast[k]?.5:0;}
  const brier=Object.fromEntries(keys.map(k=>[k,forecasts.length?forecasts.reduce((s,r)=>s+(r.forecast[k]-Number(r.witnessed))**2,0)/forecasts.length:null]));
  scopes.push({scope,counts,n:forecasts.length,witnessed:yes.length,brier,forecasts,opportunities});
 }
 out.push({seed:d.site.ecologySeed,seconds:d.plannedSeconds,scopes});
}
aggregate.brier=Object.fromEntries(keys.map(k=>[k,aggregate.n?aggregate.errors[k]/aggregate.n:null]));
aggregate.withinIndividualAUC=Object.fromEntries(keys.map(k=>[k,aggregate.pairs?aggregate.order[k]/aggregate.pairs:null]));
const result={checks,authority:false,analysisOnly:true,aggregate,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,aggregate,out:out.map(x=>({seed:x.seed,scopes:x.scopes.map(z=>({actor:z.scope.actor,n:z.n,witnessed:z.witnessed,brier:z.brier,counts:z.counts,opportunities:z.opportunities}))}))}));
