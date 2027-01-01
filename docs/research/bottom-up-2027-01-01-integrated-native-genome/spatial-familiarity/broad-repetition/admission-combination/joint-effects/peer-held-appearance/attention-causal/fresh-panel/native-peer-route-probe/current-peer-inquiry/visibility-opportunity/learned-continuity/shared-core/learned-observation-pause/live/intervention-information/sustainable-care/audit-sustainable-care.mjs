// Research-only own actual physiology ledger and visible opportunity
// diagnosis. Never supplies energy stocks, hidden nutrition, or future
// outcomes to the agent as inputs.
import fs from 'node:fs';import a from 'node:assert/strict';
const inc=(o,k)=>o[k]=(o[k]??0)+1,key=JSON.stringify,same=(a,b)=>key(a)===key(b);let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++};const out=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.plannedSeconds,1800);
 const requests=new Map(),byToken=new Map();
 for(const x of d.rows){const r=x.row;if(!r?.token)continue;const tok=key(r.token);if(!byToken.has(tok))byToken.set(tok,[]);byToken.get(tok).push(x);if(r.kind==='request'){const k=key([x.actorId,x.t]);if(!requests.has(k))requests.set(k,[]);requests.get(k).push(x);}}
 const actors=[];
 for(const actor of [...new Set(d.frames.map(x=>x.actor))]){
  const halves=[];
  for(const [lo,hi] of [[0,54000],[54000,108000]]){
   const inside=x=>x.t>=lo&&x.t<hi,body=d.bodySamples.filter(x=>x.actor===actor&&x.t>=lo&&x.t<=hi),frames=d.frames.filter(x=>x.actor===actor&&inside(x)),decisions=d.decisions.filter(x=>x.actor===actor&&inside(x)),menus=d.menus.filter(x=>x.view.actor===actor&&inside(x)),peerQueries=d.peerRouteQueries.filter(x=>x.actor===actor&&inside(x)),awake=frames.filter(x=>x.awake),visible=awake.filter(x=>!!x.peer?.id);
   const needs={},needActions={},foodReceipts={},foodDispatch={},foodPairs=[],bodyEnergy={},bodyHunger={},bodyOverall={};
   for(const b of body){inc(bodyEnergy,b.body.energy);inc(bodyHunger,b.body.hunger);inc(bodyOverall,b.body.overall);}
   for(const r of decisions){inc(needs,r.need);inc(needActions,key([r.need,r.action.type]));if(!['food','water'].includes(r.need))continue;const rr=requests.get(key([actor,r.t]))??[];if(rr.length!==1){inc(foodDispatch,key([r.need,'request-ambiguous-or-unavailable']));continue;}
    const rows=byToken.get(key(rr[0].row.token)),dispatch=rows.find(x=>x.row.kind==='dispatch-return'),end=rows.find(x=>x.row.kind==='completion');
    if(!dispatch?.row.admitted){inc(foodDispatch,key([r.need,'not-admitted']));continue;}inc(foodDispatch,key([r.need,'admitted']));eq(dispatch.row.normalizedRequest,r.action);if(!end||end.t>=hi){inc(foodReceipts,key([r.need,r.action.type,'censored-at-half']));continue;}eq(end.row.token,rr[0].row.token);eq(end.row.request,r.action);
    const result=end.row.result;inc(foodReceipts,key([r.need,r.action.type,result.code]));foodPairs.push({need:r.need,action:r.action.type,decisionTick:r.t,endTick:end.t,code:result.code,ok:result.ok,duration:result.durationSeconds});
   }
   const start=body.find(x=>x.t>lo||lo===54000&&x.t===lo),end=body.at(-1);
   ok(start&&end);const a0=start.physiology,b0=end.physiology,stock=x=>x.availableEnergyKcal+x.storedEnergyKcal,delta=k=>b0.totals[k]-a0.totals[k],outside=b0.outsideAssistance.energyKcal-a0.outsideAssistance.energyKcal;
   const ledger={sampleFrom:start.t/60,sampleTo:end.t/60,availableBefore:a0.availableEnergyKcal,availableAfter:b0.availableEnergyKcal,storedBefore:a0.storedEnergyKcal,storedAfter:b0.storedEnergyKcal,stockDelta:stock(b0)-stock(a0),ingestedKcal:delta('ingestedKcal'),absorbedKcal:delta('absorbedKcal'),metabolizedKcal:delta('metabolizedKcal'),discardedKcal:delta('discardedKcal'),outsideAssistanceKcal:outside,sourceResidual:(stock(b0)-stock(a0))-(delta('absorbedKcal')-delta('metabolizedKcal')+outside),stomachRemainingBefore:a0.stomach.reduce((n,x)=>n+x.remainingKcal,0),stomachRemainingAfter:b0.stomach.reduce((n,x)=>n+x.remainingKcal,0)};
   // No fabricated conservation claim on lifecycle changes: the residual
   // is visible as diagnostic and precise epoch boundaries retained.
   const epochs=[...new Set(body.map(x=>x.epoch))];
   if(epochs.length===1)ok(Math.abs(ledger.sourceResidual)<1e-5,'same-scope energy conservation');
   const actualIngestion=d.metabolicReceipts.filter(x=>x.actor===actor&&inside(x)),feedback=d.authenticBodyFeedback.filter(x=>x.actor===actor&&inside(x)),relief={};for(const x of feedback){const y=x.feedback;inc(relief,key([y.effect,y.hunger,y.energy,y.thirst]));}
   halves.push({from:lo/60,to:hi/60,epochs,bodyEnergy,bodyHunger,bodyOverall,frames:frames.length,awakeFrames:awake.length,visiblePeerFrames:visible.length,visiblePeerFraction:awake.length?visible.length/awake.length:null,peerRouteQueries:peerQueries.length,optionalUnderstandingMenus:menus.filter(x=>x.need==='understanding').length,decisions:decisions.length,needs,needActions,foodDispatch,foodReceipts,actualMetabolicReceipts:actualIngestion.length,authenticFeedback:relief,energyLedger:ledger,foodPairs});
  }
  actors.push({actor,halves});
 }
 out.push({seed:d.site.ecologySeed,actors});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,actors:x.actors.map(y=>({actor:y.actor,halves:y.halves.map(z=>({from:z.from,visiblePeerFraction:z.visiblePeerFraction,peerRouteQueries:z.peerRouteQueries,optionalUnderstandingMenus:z.optionalUnderstandingMenus,needs:z.needs,actualMetabolicReceipts:z.actualMetabolicReceipts,energyLedger:z.energyLedger}))}))}))}));
