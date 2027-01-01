import fs from 'node:fs';import a from 'node:assert/strict';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),keys=['actionGeneral','actionCoarse','passiveGeneral','passiveCoarse','blendGeneral','blendCoarse','noWitness'],empty=()=>Object.fromEntries(keys.map(k=>[k,0])),out=[];
for(let i=3;i<process.argv.length;i+=2){
 const d=JSON.parse(fs.readFileSync(process.argv[i])),proof=JSON.parse(fs.readFileSync(process.argv[i+1]));eq(d.site.ecologySeed,proof.seed);ok(proof.identicalExistingSensoryMemories);const scopes=[];
 for(const s of d.interventionLive){const verified=proof.scopes.find(x=>x.horizon===300&&same(x.scope,s.scope));if(!verified?.counts)continue;const errors=empty(),examples=[];
  for(const row of s.records.filter(x=>x.horizon===300)){const r=row.record,q=s.predictions.find(x=>x.horizon===300&&x.t===r.decisionTick&&x.action===r.action);ok(q);const p=q.prediction,b=q.passive;
   if(p.reason!=='own-intervention-information-estimate'||b.reason!=='own-observed-window-estimate')continue;
   eq(p.authority,false);eq(b.authority,false);ok(q.t<r.recognizedTick);
   const w=p.general.count/(p.general.count+3),wc=p.coarse.count/(p.coarse.count+3),v={actionGeneral:p.general.p,actionCoarse:p.coarse.p,passiveGeneral:b.general.p,passiveCoarse:b.coarse.p,blendGeneral:w*p.general.p+(1-w)*b.general.p,blendCoarse:wc*p.coarse.p+(1-wc)*b.coarse.p,noWitness:0},y=r.eventOccurred?1:0;
   for(const k of keys)errors[k]+=(v[k]-y)**2;examples.push({t:q.t,action:r.action,support:{general:p.general.count,coarse:p.coarse.count},scores:v,witness:y,authority:false});
  }
  eq(examples.length,verified.counts.pairedPassive);const brier=Object.fromEntries(keys.map(k=>[k,examples.length?errors[k]/examples.length:null]));
  scopes.push({actor:s.scope.actor,scope:s.scope,evaluated:examples.length,witnesses:examples.filter(x=>x.witness).length,errors,brier,examples});
 }
 out.push({seed:d.site.ecologySeed,arm:d.pauseArm??'ordinary-baseline',scopes});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(r=>({seed:r.seed,arm:r.arm,scopes:r.scopes.map(({actor,evaluated,witnesses,brier})=>({actor,evaluated,witnesses,brier}))}))}));
