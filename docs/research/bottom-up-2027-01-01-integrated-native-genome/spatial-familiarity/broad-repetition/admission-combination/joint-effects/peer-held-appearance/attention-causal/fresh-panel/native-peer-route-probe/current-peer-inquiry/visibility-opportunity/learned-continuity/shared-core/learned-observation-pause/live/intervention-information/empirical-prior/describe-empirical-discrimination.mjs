// Post-hoc descriptive discrimination, never a selection criterion.
// Only compare predictions within the same individual scope/horizon.
import fs from 'node:fs';const d=JSON.parse(fs.readFileSync(process.argv[3]));
const keys=['oldGeneral','oldCoarse','oldSpecific','empiricalGeneral','empiricalCoarse','empiricalSpecific','personalPooled','noWitness'],summary={};
for(const k of keys){let event=0,non=0,eventCount=0,nonCount=0,aucNumer=0,aucDenom=0;
 for(const v of d.out)for(const s of v.scopes.filter(x=>x.horizon===120)){
  const yes=s.forecasts.filter(x=>x.witnessed),no=s.forecasts.filter(x=>!x.witnessed);
  event+=yes.reduce((p,x)=>p+x.p[k],0);non+=no.reduce((p,x)=>p+x.p[k],0);eventCount+=yes.length;nonCount+=no.length;
  for(const i of yes)for(const j of no){aucNumer+=i.p[k]>j.p[k]?1:i.p[k]===j.p[k]?.5:0;aucDenom++;}
 }
 summary[k]={meanEvent:eventCount?event/eventCount:null,meanNon:nonCount?non/nonCount:null,withinActorAUC:aucDenom?aucNumer/aucDenom:null,comparisons:aucDenom,eventCount,nonCount};
}
const report={analysisOnly:true,postHoc:true,authority:false,summary};fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
