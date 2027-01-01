// Descriptive fixed-half counts; never enters a native decision or memory.
import fs from 'node:fs';import a from 'node:assert/strict';
const out=[],inc=(o,k)=>o[k]=(o[k]??0)+1;
for(const f of process.argv.slice(3)){const d=JSON.parse(fs.readFileSync(f));a.equal(d.plannedSeconds,1800);a.equal(d.proofDiagnostics.length,0);const halves=[];
 for(const actor of ['aster','mira'])for(const [from,to] of [[0,54000],[54000,108000]]){
  const inHalf=x=>x.t>=from&&x.t<to;
  const decisions=d.decisions.filter(x=>x.actor===actor&&inHalf(x)),menus=d.menus.filter(x=>x.view.actor===actor&&inHalf(x)),peer=d.peerRouteQueries.filter(x=>x.actor===actor&&inHalf(x)),body=d.bodySamples.filter(x=>x.actor===actor&&inHalf(x)),contacts=d.contacts.filter(x=>x.actorId===actor&&inHalf(x)&&x.endTick<to),need={},actions={},bodyState={},bodyThermal={},bodyEnergy={},bodyThirst={},bodyHunger={},contactResults={};
  for(const r of decisions){inc(need,r.need);inc(actions,r.action.type);}
  for(const r of body){inc(bodyState,r.body.overall);inc(bodyThermal,r.body.thermal);inc(bodyEnergy,r.body.energy);inc(bodyThirst,r.body.thirst);inc(bodyHunger,r.body.hunger);}
  for(const r of contacts)inc(contactResults,r.completion?.result?.code??'unknown');
  const scopes=d.interventionLive.filter(x=>x.scope.actor===actor),completed=scopes.flatMap(x=>x.records).filter(x=>x.horizon===120&&x.record.recognizedTick>=from&&x.record.recognizedTick<to),seen=scopes.flatMap(x=>x.predictions).filter(x=>x.horizon===120&&inHalf(x)),support=seen.filter(x=>x.wait?.reason==='own-intervention-information-estimate');
  halves.push({actor,fromSimSeconds:from/60,toSimSeconds:to/60,decisions:decisions.length,decisionNeeds:need,actions,actualMenus:menus.length,understandingMenus:menus.filter(x=>x.need==='understanding').length,visiblePeerQueries:peer.length,protectedPeerQueries:peer.filter(x=>x.protected).length,bodySamples:body.length,bodyState,bodyThermal,bodyEnergy,bodyThirst,bodyHunger,contactResults,comparableOwnShortEpisodes:completed.length,shortWitnesses:completed.filter(x=>x.record.eventOccurred).length,waitSupportedQueries:support.length});
 }
 out.push({seed:d.site.ecologySeed,halves});
}
const report={authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
