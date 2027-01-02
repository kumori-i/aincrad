import fs from 'node:fs';import a from 'node:assert/strict';import {observedRecognizedGestureInquiry as recognized} from './observed-recognized-gesture-inquiry.mjs';import {observedSampleInquiry as endpoint} from './observed-sample-inquiry.mjs';import {ownSampleHistory} from './own-sample-history.mjs';import {attest} from './native-prediction-port.mjs';import {cue} from './peer-cue.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),keys=['actor','session','epoch','scene'],match=(s,x)=>x&&keys.every(k=>s[k]===x[k]),inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const ok=x=>{a.ok(x);checks++},eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++};const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),counts={},detail={},opportunities=[],recognizedMemory=[],nearMisses=[];eq(d.proofDiagnostics.length,0);
 for(const port of d.heldGestureLive){
  for(const x of port.queries){
   if(x.prediction.reason!=='tentative-own-pattern-match'||x.prediction.motor!=='sample')continue;
   const fr=d.heldHandlingFrames.find(y=>y.actor===x.actor&&y.t===x.end),after=d.frames.find(y=>y.actor===x.actor&&y.t===x.end+15);
   ok(fr&&after&&fr.peer.visibility==='handling'&&fr.peer.item.id===x.target&&after.peer?.id===x.peer);
   const c=cue(fr.peer.item),e=x.prediction.options[0].events;ok(c&&e.length>=2);
   for(const id of e){const record=port.templates.find(t=>t.event===id&&t.end<x.start);ok(record&&record.motor==='sample');}
   const priorFrame=d.heldHandlingFrames.find(y=>y.actor===x.actor&&y.t===x.start-15),nextFrame=d.heldHandlingFrames.find(y=>y.actor===x.actor&&y.t===x.end+15),strictBoundary=priorFrame?.peer.visibility==='still'&&nextFrame?.peer.visibility==='still';
   recognizedMemory.push({strictBoundary,...port.scope,scene:fr.scene,peer:x.peer,sourceTarget:x.target,sourceCue:c,t:after.t,at:after.at,provenance:'recognized-visible-peer-gesture',uncertain:true,motor:'sample',ownEvidenceEvents:e,queryStart:x.start,queryEnd:x.end});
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
   z=recognized(sc,entry,learned,ownChains,samples,own,false),strict=recognized(sc,entry,learned.filter(x=>x.strictBoundary),ownChains,samples,own,false),old=endpoint(sc,entry,known,ownChains,samples,own,false);inc(counts,z.reason);inc(counts,'strict-'+strict.reason);inc(counts,'endpoint-'+old.reason);
  // Diagnose actual offered alternatives, without relaxing or changing any gate.
  const live=learned.filter(w=>q.t-w.t<=3600&&w.at<m.at),stale=learned.filter(w=>q.t-w.t>3600);
  const base=m.trace.choices[0];
  if(live.length)inc(detail,'menu-has-live-recognition');else if(stale.length)inc(detail,'menu-only-stale-recognition');
  if(base.action?.type==='sample')inc(detail,'ordinary-already-samples');
  const available=m.trace.choices.flatMap((c,i)=>i===0||i===m.trace.sequence||i===m.trace.freeHand||c.action?.type!=='sample'?[]:[{c,i}]);
  if(!available.length)inc(detail,'no-existing-optional-sample');
  for(const {c,i} of available){
   inc(detail,'sample-alternatives');
   const gap=base.score-c.score,target=c.action.targetId,os=m.view.objects.filter(o=>o.id===target&&o.scene===sc.scene),o=os[0],k=cue(o),knownCue=ownChains.some(r=>r.recognizedAt<m.at&&r.outputCue===k),priorAttempt=samples.some(r=>r.t<q.t&&(r.target===target||r.cue===k)),unresolved=samples.some(r=>r.t<q.t&&r.cue===null);
   if(!m.view.inventory.includes(target)||os.length!==1||!k){inc(detail,'alternative-not-own-visible-held');continue;}
   const matchLive=live.filter(w=>w.sourceTarget!==target&&w.sourceCue===k),matchStale=stale.filter(w=>w.sourceTarget!==target&&w.sourceCue===k);
   if(matchLive.length)inc(detail,'alternative-live-cue-match');else if(matchStale.length)inc(detail,'alternative-stale-cue-match');
   if(knownCue)inc(detail,'alternative-known-bodily-cue');
   if(priorAttempt)inc(detail,'alternative-prior-own-cue-or-target-attempt');
   if(unresolved)inc(detail,'alternative-unresolved-prior-sample-cue');
   if(!(gap>0&&gap<1.5))inc(detail,'alternative-not-near-tie');
   if(knownCue||priorAttempt||unresolved)continue;
   inc(detail,'alternative-own-novel');
   if(matchLive.length)inc(detail,'alternative-own-novel-live-cue-match');
   else if(matchStale.length)inc(detail,'alternative-own-novel-stale-cue-match');
   if(matchLive.length||matchStale.length)nearMisses.push({scope:sc,t:q.t,at:m.at,target,cue:k,gap,ordinary:m.actual,choice:c.action,matchLive:matchLive.length,matchStale:matchStale.length,knownCue,priorAttempt,unresolved,selector:z.reason});
  }
  if(z.reason==='eligible'){opportunities.push({scope:sc,t:q.t,at:m.at,z,strict,old,actual:m.actual});inc(counts,old.reason==='eligible'?'both-eligible':'recognized-only-eligible');}
 }
 out.push({seed:d.site.ecologySeed,arm:d.phenotypeArm,recognized:recognizedMemory.length,counts,detail,nearMisses,opportunities});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,arm:x.arm,recognized:x.recognized,counts:x.counts,detail:x.detail,nearMisses:x.nearMisses.length,opportunities:x.opportunities.length}))}));
