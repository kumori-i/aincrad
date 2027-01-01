import fs from 'node:fs';import a from 'node:assert/strict';const d=JSON.parse(fs.readFileSync(process.argv[3]));let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),out=[];
const sq=(p,y)=>(p-Number(y))**2;
eq(d.proofDiagnostics.length,0);
for(const p of d.sensoryExpertLive){
 const selected=p.queries.filter(q=>q.selection.selected!=='base');if(!selected.length){out.push({actor:p.scope.actor,queries:p.queries.length,nonBase:0});continue;}
 const q=selected[0],feature=q.selection.candidates.find(x=>x.name===q.selection.selected);ok(feature?.supported);
 const priorPort=d.observedChangeLive.find(x=>same(x.scope,p.scope)),base=priorPort.queries.find(x=>x.t===q.t);ok(base);
 const ix=['base','phase','joint'].indexOf(feature.name);ok(ix>0);
 const prior=p.calibration.filter(x=>x.recognizedTick<q.t).slice(-64),eligible=prior.filter(x=>x.forecasts[0].context===base.context.coarse&&x.forecasts[ix].context===feature.context);
 eq(eligible.length,feature.calibrationCount);eq(eligible.filter(x=>x.eventOccurred).length,feature.witnessed);ok(eligible.length>=4);ok(feature.witnessed>0&&feature.witnessed<eligible.length);
 const advantage=eligible.reduce((z,r)=>z+sq(r.forecasts[0].p,r.eventOccurred)-sq(r.forecasts[ix].p,r.eventOccurred),0);eq(advantage/eligible.length,feature.meanAdvantage);ok(advantage>0);eq(q.forecast.selected,feature.p);
 const route=d.peerRouteQueries.find(z=>z.actor===p.scope.actor&&z.t===q.t);ok(route);const m=d.menus.find(z=>z.view.actor===p.scope.actor&&z.t===q.t);ok(m);eq(q.selection.authority,false);
 out.push({actor:p.scope.actor,queries:p.queries.length,nonBase:selected.length,first:{t:q.t,at:q.t/60,selected:feature.name,baseline:q.forecast.base,selectedProbability:q.forecast.selected,calibrationCount:eligible.length,earlierWitnessed:feature.witnessed,earlierNoWitness:eligible.length-feature.witnessed,meanAdvantage:feature.meanAdvantage,priorRecognitionTicks:eligible.map(x=>x.recognizedTick),actualNativeSelection:m.actual}});
}
const result={checks,authority:false,seed:d.site.ecologySeed,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
