import fs from 'node:fs';import a from 'node:assert/strict';import {forecastRelativeVisibility} from './relative-visibility-forecast.mjs';import {bodyAllows,distance} from './peer-cue.mjs';
const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},out=[];let checks=0;
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path)),actors=new Map(),counts={},records=[];eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 for(const f of d.frames){if(!actors.has(f.actor))actors.set(f.actor,[]);actors.get(f.actor).push(f);}
 for(const q of d.peerRouteQueries){
  const frames=actors.get(q.actor),s=q.scope,priorIndex=frames.findIndex(f=>f.t===q.prior.t&&f.epoch===s.epoch&&f.scene===s.scene);ok(priorIndex>=0);const p=frames[priorIndex];eq(p.peer,q.prior.peer);eq(p.position,q.position);ok(p.t<q.t&&q.t-p.t<=15);eq(q.distance,distance(q.position,q.peer.position));
  const earlier=frames.slice(Math.max(0,priorIndex-2),priorIndex+1);
  const projection=earlier.map(f=>({actor:f.actor,session:s.session,epoch:f.epoch,scene:f.scene,t:f.t,at:f.at,entity:f.peer?.id,visible:f.awake&&!!f.peer,observerPosition:f.position,entityPosition:f.peer?.position}));
  projection.push({...s,t:q.t,at:q.at,entity:q.peer.id,visible:true,observerPosition:q.position,entityPosition:q.peer.position});
  const safe=!q.protected&&bodyAllows(q.body,q.lifecycle),nearRoute=!!q.route&&distance(q.route.target,q.peer.position)<=80;
  for(const h of [1,3,5]){
   const g=counts[h]??{queries:0,labels:0,censored:0,abstain:0,byReason:{},evaluated:0,losses:0,truePositive:0,falsePositive:0,trueNegative:0,falseNegative:0,baselineCorrect:0,safeNearRouteLosses:0,safeNearRouteLossWithPrediction:0,noPriorAppearanceSafeNearLoss:0};
   counts[h]=g;g.queries++;
   const future=frames.filter(f=>f.t>q.t&&f.t<=q.t+h*60);
   const label=future.length===h*4&&future[0].t-q.t<=15&&future.every((f,i)=>f.awake&&f.epoch===s.epoch&&f.scene===s.scene&&(!i||f.t-future[i-1].t===15))?future.some(f=>f.peer?.id!==q.peer.id):null;
   if(label===null){g.censored++;continue;}g.labels++;
   if(label&&safe&&nearRoute){g.safeNearRouteLosses++;if(q.priorAppearance===0)g.noPriorAppearanceSafeNearLoss++;}
   const z=forecastRelativeVisibility(s,projection,{radius:400,maxGapSeconds:.25,horizonSeconds:h});eq(z.authority,false);g.byReason[z.reason]=(g.byReason[z.reason]??0)+1;
   if(typeof z.predictedRangeLoss!=='boolean'){g.abstain++;continue;}
   g.evaluated++;if(label)g.losses++;else g.baselineCorrect++;
   if(z.predictedRangeLoss&&label){g.truePositive++;if(safe&&nearRoute)g.safeNearRouteLossWithPrediction++;}else if(z.predictedRangeLoss)g.falsePositive++;else if(label)g.falseNegative++;else g.trueNegative++;
   if(z.predictedRangeLoss||label)records.push({actor:q.actor,t:q.t,at:q.at,horizon:h,priorAppearance:q.priorAppearance,safe,nearRoute,prediction:z,actualVisibilityLoss:label});
  }
 }
 out.push({seed:d.site.ecologySeed,arm:d.peerInquiryArm??'read-only-baseline',counts,records});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,analysisOnly:true,out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({records,...x})=>x)}));
