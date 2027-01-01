import fs from 'node:fs';import a from 'node:assert/strict';import {createFunctionalAppraisal} from './functional-appraisal.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),out=[];
for(let i=3;i<process.argv.length;i+=2){
 const d=JSON.parse(fs.readFileSync(process.argv[i])),proof=JSON.parse(fs.readFileSync(process.argv[i+1]));eq(d.site.ecologySeed,proof.seed);eq(proof.authority,false);ok(proof.identicalExistingSensoryMemories);const scopes=[];
 for(const live of d.interventionLive){const v=proof.scopes.find(x=>x.actor===live.scope.actor&&x.horizon===120&&same(x.scope,live.scope));if(!v?.counts)continue;
  const actual=live.records.filter(x=>x.horizon===120).map(x=>x.record),pred=live.predictions.filter(x=>x.horizon===120),s=live.scope;eq(actual.length,v.counts.complete);
  let permit=null;const m=createFunctionalAppraisal(s,(_,x)=>permit===x?x:null),counts={complete:actual.length,abstain:0,events:0,witnessedEvents:0,noneWitnessedEvents:0},events=[];
  for(const r of actual){const q=pred.find(q=>q.t===r.decisionTick&&q.action===r.action);ok(q);const p=q.prediction;eq(p.authority,false);
   if(p.reason!=='own-intervention-information-estimate'||p.general.count<2){counts.abstain++;continue;}
   const use=p.coarse.count>=2?p.coarse:p.general,probability=r.eventOccurred?use.p:1-use.p;ok(Number.isFinite(probability)&&probability>=0&&probability<=1);ok(r.recognizedTick>q.t);
   const evidence={...s,channel:'predictionSurprise',identity:'own-information-window:'+r.id,at:r.recognizedTick/60,strength:1-probability};
   permit=evidence;const z=m.receive(evidence);permit=null;ok(z);eq(z.channel,'predictionSurprise');eq(z.strength,1-probability);eq(z.after.controlDiscrepancy,0);eq(z.after.bodilyRelief,0);eq(z.after.bodilyConcern,0);
   counts.events++;if(r.eventOccurred)counts.witnessedEvents++;else counts.noneWitnessedEvents++;
   events.push({decisionTick:r.decisionTick,recognizedTick:r.recognizedTick,action:r.action,earlierCount:use.count,predictedWitness:use.p,witnessed:r.eventOccurred,appraisal:z,authority:false});
  }
  scopes.push({actor:s.actor,scope:s,counts,events,final:m.stats()});
 }
 out.push({seed:d.site.ecologySeed,arm:d.pauseArm??'ordinary-baseline',scopes});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(r=>({seed:r.seed,arm:r.arm,scopes:r.scopes.map(({actor,counts})=>({actor,counts}))}))}));
