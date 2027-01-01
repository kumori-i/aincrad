import fs from 'node:fs';import a from 'node:assert/strict';
import {deriveOwnVisibleContactPhase as derive,CONTACT_PHASE_RULES as P} from './visible-contact-phase.mjs';
import {createOwnObservedWindowPredictor as make} from './own-observed-window-predictor.mjs';
import {createOwnSensoryExpertJudgment as judge} from './own-sensory-expert-judgment.mjs';
import {assessLearnedObservationPause as gate} from './learned-observation-pause.mjs';
const out=[],h=300,cadence=15,names=['base','phase','joint'],keys=['base','phase','joint','selected','noWitness'];let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),inc=(o,k)=>o[k]=(o[k]??0)+1,aggregate={n:0,witnessed:0,calibration:0,selectedCounts:{},errors:Object.fromEntries(keys.map(k=>[k,0])),pairs:0,order:Object.fromEntries(keys.map(k=>[k,0])),newOnly:0,baseOnly:0,both:0};
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);const scopes=[];
 for(const p of d.observedChangeLive){
  const scope=p.scope,frames=d.frames.filter(x=>x.actor===scope.actor&&x.epoch===scope.epoch&&x.scene===scope.scene),forecasts=[],opportunities=[],allQueries=[],calibrationRecords=[],counts={},pending=new Map();let permit=null,judgePermit=null;
  const models=names.map(()=>make(scope,h,(_,x)=>x===permit?x:null)),j=judge(scope,h,names,(_,x)=>x===judgePermit?x:null);
  function descriptor(t,source,oldContext){const earlier=frames.filter(x=>x.t<t).slice(-P.historyLimit),samples=earlier.map(x=>({...scope,t:x.t,source:x.peer?.id??null,awake:x.awake,contact:x.peerLocalContact?.visibility==='radius'||x.peerMotor?.visibility==='pose'?'contact':x.peerMotor?.visibility==='still'?'no-contact':'unknown',authority:false,provenance:'own-visible-contact-sample'}));
   const z=derive(scope,{...scope,t,source,cadence,horizon:h},samples,(_,x)=>x),phase=z.reason==='own-visible-contact-phase'?z.context:'phase-unavailable';
   return {last:earlier.at(-1),contexts:[oldContext,{coarse:phase,fine:oldContext.fine},{coarse:oldContext.coarse,fine:JSON.stringify([oldContext.fine,phase])}]};}
  function predict(t,source,cs){return models.map((m,i)=>m.predict({...scope,t,source,observed:true,context:cs[i]}));}
  function set(ps,cs){if(ps.some(x=>x.reason!=='own-observed-window-estimate'))return null;const v=[ps[0].coarse,ps[1].coarse,ps[2].specific],c=[cs[0].coarse,cs[1].coarse,JSON.stringify([cs[2].coarse,cs[2].fine])];return v.map((x,i)=>({name:names[i],context:c[i],p:x.p,count:x.count}));}
  function supports(xs){return xs&&xs.every(x=>x.count>0);}
  const events=[...p.training.flatMap(r=>[{kind:'start',t:r.startTick,r},{kind:'end',t:r.recognizedTick,r}]),...p.queries.map(v=>({kind:'query',t:v.t,v}))].sort((x,y)=>x.t-y.t||({query:0,start:1,end:2}[x.kind]-{query:0,start:1,end:2}[y.kind]));
  for(const e of events){
   if(e.kind==='start'){
    const r=e.r,desc=descriptor(r.startTick+1,r.source,r.context);eq(desc.last?.t,r.startTick);const cs=desc.contexts,ps=predict(r.startTick,r.source,cs),xs=set(ps,cs);pending.set(r.startTick,{cs,xs});continue;
   }
   if(e.kind==='end'){
    const r=e.r,old=pending.get(r.startTick);ok(old);pending.delete(r.startTick);
    for(let i=0;i<models.length;i++){const z={...r,context:old.cs[i]};permit=z;eq(models[i].receive(z).reason,'retained-own-observed-window');permit=null;}
    if(supports(old.xs)){const row={...scope,source:r.source,startTick:r.startTick,recognizedTick:r.recognizedTick,forecasts:old.xs,eventOccurred:r.eventOccurred,complete:true,observedAtStart:true,provenance:'own-completed-sensory-expert-calibration',authority:false};judgePermit=row;eq(j.receive(row).reason,'retained-own-expert-calibration');judgePermit=null;calibrationRecords.push(row);aggregate.calibration++;inc(counts,'paired-calibrations');}
    continue;
   }
   const v=e.v,q=d.peerRouteQueries.find(x=>x.actor===scope.actor&&x.t===v.t);ok(q);eq(q.scope,scope);const desc=descriptor(v.t,q.peer.id,v.context);eq(desc.last?.t,q.prior.t);const cs=desc.contexts,ps=predict(v.t,q.peer.id,cs);eq(ps[0],v.prediction,'baseline exact earlier learned forecast');
   const xs=set(ps,cs);if(!xs){inc(counts,'no-prior');continue;}
   let selection={reason:'unsupported-current-feature-context',authority:false,selected:'base',p:xs[0].p,count:xs[0].count,candidates:[]};
   if(supports(xs)){const z={...scope,t:v.t,source:q.peer.id,observed:true,authority:false,forecasts:xs};judgePermit=z;selection=j.choose(z);judgePermit=null;ok(selection.selected);}
   allQueries.push({t:v.t,forecast:{base:xs[0].p,phase:xs[1].p,joint:xs[2].p,selected:selection.p,noWitness:0},selection,counts:xs.map(x=>x.count),calibrationRetained:j.inspect().length});const future=frames.filter(z=>z.t>v.t&&z.t<=v.t+h);if(future.length!==20||future[0].t-v.t>cadence||!future.every((z,i)=>z.awake&&(!i||z.t-future[i-1].t===cadence))){inc(counts,'censored-query');continue;}
   const y=p.witnesses.some(w=>w.source===q.peer.id&&w.begin>=v.t&&w.end<=v.t+h),pred={base:xs[0].p,phase:xs[1].p,joint:xs[2].p,selected:selection.p,noWitness:0};
   aggregate.n++;aggregate.witnessed+=Number(y);inc(aggregate.selectedCounts,selection.selected);inc(counts,selection.reason);for(const k of keys)aggregate.errors[k]+=(pred[k]-Number(y))**2;
   const row={t:v.t,forecast:pred,witnessed:y,selection,counts:xs.map(x=>x.count),calibrationRetained:j.inspect().length};forecasts.push(row);
   const m=d.menus.find(z=>z.view.actor===scope.actor&&z.t===v.t);if(!m||!m.actualMatch||!same(q.base.action,m.actual)||m.need!=='understanding'){inc(counts,'preserve-native-choice-mismatch');continue;}
   const target=q.base.action.targetId??q.base.origin?.objectId??null,known=!!target&&m.records.some(z=>z.actor===q.actor&&z.session===q.scope.session&&z.epoch===q.scope.epoch&&z.at<q.at&&z.target===target&&z.kind==='change'&&(q.base.action.type==='move'||z.verb===q.base.action.type));
   function assess(p,c){const g={t:v.t,horizonSeconds:5,general:ps[0].general.p,conditioned:p,generalCount:ps[0].general.count,contextCount:c,authority:false};return gate(scope,{actor:q.actor,scope:q.scope,t:q.t,optional:true,protected:q.protected,currentKnownUseful:known,visible:!!q.peer?.id,lifecycle:q.lifecycle,body:q.body,base:q.base,forecast:g},(_,z)=>z===g?g:null);}
   const old=assess(xs[0].p,xs[0].count),next=assess(selection.p,selection.count),o=old.reason==='eligible-observation-pause',n=next.reason==='eligible-observation-pause';
   if(o&&n)aggregate.both++;else if(o)aggregate.baseOnly++;else if(n)aggregate.newOnly++;
   if(o||n)opportunities.push({...row,scope,old,next,ordinaryActual:m.actual});
  }
  const yes=forecasts.filter(x=>x.witnessed),no=forecasts.filter(x=>!x.witnessed);for(const x of yes)for(const y of no){aggregate.pairs++;for(const k of keys)aggregate.order[k]+=x.forecast[k]>y.forecast[k]?1:x.forecast[k]===y.forecast[k]?.5:0;}
  const brier=Object.fromEntries(keys.map(k=>[k,forecasts.length?forecasts.reduce((v,r)=>v+(r.forecast[k]-Number(r.witnessed))**2,0)/forecasts.length:null]));
  scopes.push({scope,counts,n:forecasts.length,witnessed:yes.length,brier,forecasts,opportunities,allQueries,calibrationRecords});
 }
 out.push({seed:d.site.ecologySeed,band:d.site.band,seconds:d.plannedSeconds,scopes});
}
aggregate.brier=Object.fromEntries(keys.map(k=>[k,aggregate.n?aggregate.errors[k]/aggregate.n:null]));aggregate.withinIndividualAUC=Object.fromEntries(keys.map(k=>[k,aggregate.pairs?aggregate.order[k]/aggregate.pairs:null]));
const result={checks,authority:false,analysisOnly:true,aggregate,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,aggregate,out:out.map(x=>({seed:x.seed,band:x.band,scopes:x.scopes.map(z=>({actor:z.scope.actor,n:z.n,witnessed:z.witnessed,brier:z.brier,counts:z.counts,opportunities:z.opportunities}))}))}));
