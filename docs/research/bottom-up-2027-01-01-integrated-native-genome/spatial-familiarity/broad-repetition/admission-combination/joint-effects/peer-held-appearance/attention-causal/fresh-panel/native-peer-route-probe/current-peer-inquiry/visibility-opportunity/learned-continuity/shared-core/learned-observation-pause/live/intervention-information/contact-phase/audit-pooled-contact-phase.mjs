// Exploratory diagnostic after phase-category inspection. No independent
// claim: quantify whether personally learned cross-action phase association
// helps compared with pooled current-pose context; no action effect claim.
import fs from 'node:fs';import a from 'node:assert/strict';
const phase=JSON.parse(fs.readFileSync(process.argv[3])),out=[],tot={evaluated:0,witnessed:0,old:0,pooledPhase:0,pooledBase:0,noWitness:0,phasePairs:0,phaseOrder:0,baseOrder:0,oldOrder:0};let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const mean=x=>(x.filter(r=>r.eventOccurred).length+1)/(x.length+2),shr=(x,p)=>(x.filter(r=>r.eventOccurred).length+3*p)/(x.length+3);
for(const f of process.argv.slice(4)){const d=JSON.parse(fs.readFileSync(f)),site=phase.out.find(x=>x.seed===d.site.ecologySeed);ok(site);
 for(const p of d.interventionLive){const s=site.scopes.find(x=>x.actor===p.scope.actor);ok(s);const r=p.records.filter(x=>x.horizon===120).map(x=>x.record),phaseByTick=new Map(s.forecasts.map(x=>[x.t,x])),rows=[];
 // Phase input for all admitted records including initial no-action-support
 // is recomputed from prior observed frames, not filled from future.
 const all=r.map(x=>{const fs=d.frames.filter(z=>z.actor===p.scope.actor&&z.epoch===p.scope.epoch&&z.scene===p.scope.scene&&z.t<x.decisionTick).slice(-64),q=d.peerRouteQueries.find(z=>z.actor===p.scope.actor&&z.t===x.decisionTick);ok(q&&fs.length);const cur=fs.at(-1);eq(cur.t,q.prior.t);
 const state=f=>f.peerLocalContact?.visibility==='radius'||f.peerMotor?.visibility==='pose'?'contact':f.peerMotor?.visibility==='still'?'no-contact':'unknown';let name='phase-unavailable';
 if(cur.awake&&cur.peer?.id===x.source&&x.decisionTick-cur.t<=15){if(state(cur)==='no-contact')name='no-contact';else if(state(cur)==='contact'){let first=cur,known=false;for(let i=fs.length-2;i>=0;i--){const y=fs[i];if(first.t-y.t!==15||!y.awake||y.peer?.id!==x.source||state(y)==='unknown')break;if(state(y)==='no-contact'){known=true;break;}first=y;}name=known?(cur.t-first.t<60?'recent-contact':'sustained-contact'):'contact-onset-unknown';}}
 return {...x,phase:name};
 });
 for(const x of all){const q=phaseByTick.get(x.decisionTick);if(!q)continue;eq(q.phase,x.phase);eq(q.witnessed,x.eventOccurred);const prior=all.filter(y=>y.recognizedTick<x.decisionTick).slice(-64);ok(prior.length>0);const samePhase=prior.filter(y=>y.phase===x.phase),otherPhase=prior.filter(y=>y.phase!==x.phase),sameBase=prior.filter(y=>y.context.coarse===x.context.coarse),otherBase=prior.filter(y=>y.context.coarse!==x.context.coarse);
 const pp=samePhase.length?shr(samePhase,mean(otherPhase)):mean(prior),pb=sameBase.length?shr(sameBase,mean(otherBase)):mean(prior),y=Number(x.eventOccurred);tot.evaluated++;tot.witnessed+=y;tot.old+=(q.old-y)**2;tot.pooledPhase+=(pp-y)**2;tot.pooledBase+=(pb-y)**2;tot.noWitness+=y;rows.push({t:x.decisionTick,witnessed:x.eventOccurred,phase:x.phase,priorPhase:samePhase.length,pooledPhase:pp,pooledBase:pb,old:q.old});
 }
 let yes=rows.filter(x=>x.witnessed),no=rows.filter(x=>!x.witnessed);for(const x of yes)for(const y of no){tot.phasePairs++;tot.phaseOrder+=x.pooledPhase>y.pooledPhase?1:x.pooledPhase===y.pooledPhase?.5:0;tot.baseOrder+=x.pooledBase>y.pooledBase?1:x.pooledBase===y.pooledBase?.5:0;tot.oldOrder+=x.old>y.old?1:x.old===y.old?.5:0;}
 out.push({seed:site.seed,actor:s.actor,rows});
 }
}
const brier=Object.fromEntries(['old','pooledPhase','pooledBase','noWitness'].map(k=>[k,tot[k]/tot.evaluated]));const report={checks,analysisOnly:true,postHoc:true,authority:false,tot,brier,withinActorPhaseAUC:tot.phasePairs?tot.phaseOrder/tot.phasePairs:null,withinActorBaseAUC:tot.phasePairs?tot.baseOrder/tot.phasePairs:null,withinActorOldAUC:tot.phasePairs?tot.oldOrder/tot.phasePairs:null,out};fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({checks,tot,brier,withinActorPhaseAUC:report.withinActorPhaseAUC,withinActorBaseAUC:report.withinActorBaseAUC,withinActorOldAUC:report.withinActorOldAUC}));
