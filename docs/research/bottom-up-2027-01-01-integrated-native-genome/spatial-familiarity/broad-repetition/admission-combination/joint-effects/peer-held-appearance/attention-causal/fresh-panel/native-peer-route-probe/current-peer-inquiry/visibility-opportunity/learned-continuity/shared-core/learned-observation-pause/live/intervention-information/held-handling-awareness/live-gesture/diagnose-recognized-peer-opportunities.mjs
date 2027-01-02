import fs from 'node:fs';import a from 'node:assert/strict';import {observedRecognizedGestureInquiry as recognized} from './observed-recognized-gesture-inquiry.mjs';import {observedSampleInquiry as endpoint} from './observed-sample-inquiry.mjs';import {ownSampleHistory} from './own-sample-history.mjs';import {attest} from './native-prediction-port.mjs';import {cue} from './peer-cue.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),keys=['actor','session','epoch','scene'],match=(s,x)=>x&&keys.every(k=>s[k]===x[k]),inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const ok=x=>{a.ok(x);checks++},eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++};const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),counts={},opportunities=[],recognizedMemory=[];eq(d.proofDiagnostics.length,0);
 for(const port of d.heldGestureLive){
  for(const x of port.queries){
   if(x.prediction.reason!=='tentative-own-pattern-match'||x.prediction.motor!=='sample')continue;
   const fr=d.heldHandlingFrames.find(y=>y.actor===x.actor&&y.t===x.end),after=d.frames.find(y=>y.actor===x.actor&&y.t===x.end+15);
   ok(fr&&after&&fr.peer.visibility==='handling'&&fr.peer.item.id===x.target&&after.peer?.id===x.peer);
   const c=cue(fr.peer.item),e=x.prediction.options[0].events;ok(c&&e.length>=2);
   for(const id of e){const record=port.templates.find(t=>t.event===id&&t.end<x.start);ok(record&&record.motor==='sample');}
   recognizedMemory.push({...port.scope,scene:fr.scene,peer:x.peer,sourceTarget:x.target,sourceCue:c,t:after.t,at:after.at,provenance:'recognized-visible-peer-gesture',uncertain:true,motor:'sample',ownEvidenceEvents:e,queryStart:x.start,queryEnd:x.end});
  }
 }
 for(const q of d.sampleQueries){
  // Native callback reached only after higher optional own-only/body,
  // agency, admission and earlier proposal gates. Ignore existing
  // selected social alternatives or protected late menu; this is a
  // candidate-only diagnostic, not an intervention.
  const m=d.menus.find(y=>y.t===q.t&&y.view.actor===q.actor),b=d.menuBodies.find(y=>y.t===q.t&&y.actor===q.actor);if(!m||!b||!m.actualMatch||m.need!=='understanding'||m.trace.selected!==0||m.trace.sequence===0||m.trace.freeHand===0){inc(counts,'not-actual-unprotected-ordinary');continue;}
  const sc=q.scope,entry={...m,body:b.body,lifecycle:b.lifecycle},ownChains=d.chainReceipts.filter(y=>y.t<q.t&&match(sc,y.record)).map(y=>y.record),samples=ownSampleHistory(sc,q.t,d),own=d.contacts.filter(c=>c.actorId===q.actor&&c.endTick<q.t).map(c=>attest(q.actor,c)).filter(r=>match(sc,r));
  const learned=recognizedMemory.filter(x=>match(sc,x)&&x.t<q.t).slice(-64),
   known=d.expressionWitnesses.filter(x=>x.actor===q.actor&&x.t<q.t).map(x=>({...sc,peer:x.peer,sourceTarget:x.sourceTarget,sourceCue:x.sourceCue,t:x.t,at:x.at,provenance:'visible-peer-sample'})).slice(-64),
   z=recognized(sc,entry,learned,ownChains,samples,own,false),old=endpoint(sc,entry,known,ownChains,samples,own,false);inc(counts,z.reason);inc(counts,'endpoint-'+old.reason);
  if(z.reason==='eligible'){opportunities.push({scope:sc,t:q.t,at:m.at,z,old,actual:m.actual});inc(counts,old.reason==='eligible'?'both-eligible':'recognized-only-eligible');}
 }
 out.push({seed:d.site.ecologySeed,recognized:recognizedMemory.length,counts,opportunities});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,recognized:x.recognized,counts:x.counts,opportunities:x.opportunities.length}))}));
