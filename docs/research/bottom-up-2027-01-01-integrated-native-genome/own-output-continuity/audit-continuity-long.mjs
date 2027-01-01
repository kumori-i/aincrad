import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnOutputContinuity} from './own-output-continuity.mjs';import {continuitySample} from './native-own-output-port.mjs';
import {looseOrigin,ownCustody,sampleReceipt,attestProcedure} from './native-loose-port.mjs';
import {NPC_RULES} from './source/src/config.js';
const [long,short]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p))),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=x=>JSON.stringify(x),cutoff=57600;
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
eq(long.site,short.site);eq(long.seconds,1920);eq(short.seconds,960);eq(long.ecologyValidation.accepted,true);eq(long.proofDiagnostics.length,0);
for(const rows of [long.prefixFinal,short.final]){const ids=rows.map(n=>n.discovery.changeMemory.worldId);ok(ids.every(x=>typeof x==='string'&&/^[0-9a-f-]{36}$/i.test(x)));eq(new Set(ids).size,1);for(const n of rows)n.discovery.changeMemory.worldId='validated-world-instance';}
eq(long.prefixFinal,short.final,'exact agent state at prior horizon');
const prefix={};
for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','readinessLive','readinessProcedures','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses']){
 const at=x=>x.endTick??x.t??x.observedAt??x.q?.t;
 if(!short[f]?.length&&!long[f]?.length){eq(long[f],short[f],f);prefix[f]=hash([]);continue;}
 // Preserve exact timestamped prefix; no result which did not yet complete.
 const xs=long[f].filter(x=>Number.isFinite(at(x))&&at(x)<=cutoff),ys=short[f].filter(x=>Number.isFinite(at(x))&&at(x)<=cutoff);
 ok(ys.length===short[f].length,'all baseline rows timestamped: '+f);eq(xs,ys,f);prefix[f]=hash(xs);
}
eq(long.appraisalEvents.filter(x=>x.at<=short.final[0].elapsed),short.appraisalEvents);prefix.appraisalEvents=hash(short.appraisalEvents);
const frames=new Map(long.frames.map(f=>[key([f.actor,f.t]),f])),menus=new Map(long.menus.map(m=>[key([m.view.actor,m.t]),m]));
const scopes=new Map(),originLog=[],changes=[],stats=new Map(),timeline=[
 ...long.contacts.map(c=>({t:c.endTick,kind:'origin',c,o:looseOrigin(c)})).filter(x=>x.o),
 ...long.continuitySamples.map(e=>({t:e.t,kind:'sample',e}))
].sort((x,y)=>x.t-y.t||(x.kind===y.kind?0:x.kind==='origin'?-1:1));
const statsByOutput=new Map();
for(const x of timeline){
 if(x.kind==='origin'){
  const o=x.o,scope={actor:o.actor,session:o.session,epoch:o.epoch,scene:o.scene},k=key([o.actor,o.session,o.epoch,o.scene]);
  if(!scopes.has(k)){const slot={scope,model:null};slot.model=createOwnOutputContinuity(scope,(_,e)=>looseOrigin(e),(_,e)=>continuitySample(scope,slot.model.ids(),e));scopes.set(k,slot);}
  const slot=scopes.get(k);eq(slot.model.originate(x.c),o);originLog.push({t:x.t,origin:o});
  statsByOutput.set(key([o.actor,o.session,o.epoch,o.scene,o.output]),{scope,origin:o,originTick:x.t,visible:0,held:0,unknown:0,visibleNoPeer:0,heldNoPeer:0,unknownNoPeer:0,firstVisible:null,firstHeld:null,firstUnknown:null,reappearAfterUnknown:0,last:null});
  continue;
 }
 const e=x.e,s=e.scope,k=key([s.actor,s.session,s.epoch,s.scene]),slot=scopes.get(k);
 ok(slot);const f=frames.get(key([e.actor,e.t]));ok(f);eq(e.awake,f.awake);eq(e.scene,f.scene);eq(e.at,f.at);eq(e.peerVisible,!!f.peer);
 const ids=slot.model.ids();ok(e.visible.every(v=>ids.includes(v.id)));
 for(const v of e.visible){ok(Math.hypot(v.position.x-f.position.x,v.position.y-f.position.y)<=NPC_RULES.visionRadius+1e-9);eq(v.scene,e.scene);}
 if(f.peer){eq(e.visible,f.objects.filter(o=>ids.includes(o.id)),'exact existing visual projection');}
 const m=menus.get(key([e.actor,e.t]));
 // A coincident actual own menu provides independent proprioception and
 // visible projection only if no own synchronous state change happened.
 if(m&&m.view.scene===e.scene&&key(m.view.position)===key(f.position)&&!long.rows.some(r=>r.actorId===e.actor&&r.t===e.t&&r.row.kind==='completion')){
  eq(e.inventory,m.view.inventory,'coincident sensed inventory');
  const old=m.view.objects.filter(o=>ids.includes(o.id)&&!m.view.inventory.includes(o.id)).map(o=>({id:o.id,scene:o.scene,position:{...o.position},appearance:{shape:o.appearance.shape,color:o.appearance.color,texture:o.appearance.texture},motion:o.motion,count:o.count}));
  // Menus are pre-dispatch. If another actor completes at this tick, the
  // world might legitimately change; skip that visual comparison.
  if(!long.rows.some(r=>r.t===e.t&&r.row.kind==='completion'))eq(e.visible,old,'coincident own visible objects');
 }
 const batch=continuitySample(s,ids,e);ok(batch);
 for(const row of batch.rows){const v=statsByOutput.get(key([s.actor,s.session,s.epoch,s.scene,row.output]));ok(v);v[row.status]++;if(!e.peerVisible)v[row.status+'NoPeer']++;
  if(v.last==='unknown'&&(row.status==='visible'||row.status==='held'))v.reappearAfterUnknown++;
  const first='first'+row.status[0].toUpperCase()+row.status.slice(1);if(v[first]===null)v[first]=e.t;
  v.last=row.status;
 }
 const z=slot.model.observe(e);ok(z!==null);changes.push(...z.map(q=>({...s,...q})));
}
eq(long.continuityOrigins,originLog,'all exact own origin endpoints');
eq(long.continuityChanges,changes,'all exact sampled status changes');
eq(long.continuityRecords,[...scopes.values()].map(x=>({scope:x.scope,records:x.model.inspect()})),'all exact private retained records');
const byToken=new Map();for(const x of long.rows){const k=key(x.row.token);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(x);}
const origins=long.contacts.map(looseOrigin).filter(Boolean),custodies=long.contacts.map(ownCustody).filter(Boolean),samples=[...byToken.values()].map(sampleReceipt).filter(Boolean);
const outputRows=[];
for(const v of statsByOutput.values()){
 const o=v.origin,own=x=>x.actor===o.actor&&x.session===o.session&&x.epoch===o.epoch&&x.scene===o.scene;
 const held=custodies.find(x=>own(x)&&x.target===o.output&&x.started>o.at);
 const sampled=held?samples.find(x=>own(x)&&x.target===o.output&&x.started>held.at):null;
 const bodily=sampled?long.chainReceipts.map(x=>x.record).filter(r=>own(r)&&r.outputTarget===o.output&&r.firstEvent===held.event&&r.secondEvent===sampled.event&&r.ingestionId===sampled.ingestion):[];
 const proof=bodily.filter(r=>attestProcedure(r,origins,custodies,samples,long.rows));
 const offers=long.menus.filter(m=>m.view.actor===o.actor&&m.view.epoch===o.epoch&&m.view.scene===o.scene&&m.at>o.at&&m.view.objects.some(x=>x.id===o.output)&&m.trace.choices.some(c=>c.action?.targetId===o.output&&c.action.type==='grasp'));
 const attempts=long.rows.filter(x=>x.actorId===o.actor&&x.row.token.session===o.session&&x.row.token.epoch===o.epoch&&x.row.kind==='completion'&&x.row.request?.targetId===o.output&&x.row.request.type==='grasp'&&x.row.end.at>o.at);
 outputRows.push({...v,ownCustody:held?{event:held.event,at:held.at}:null,ownSample:sampled?{event:sampled.event,at:sampled.at}:null,bodyEffects:proof.map(r=>({effect:r.effect,at:r.recognizedAt,event:r.recognitionEvent})),graspOffers:offers.length,graspAttempts:attempts.length,failedPaidGrasps:attempts.filter(x=>x.row.result?.ok===false&&x.row.result.durationSeconds>0).length});
}
const summarize=rs=>({origins:rs.length,visibleSamples:rs.reduce((n,x)=>n+x.visible,0),heldSamples:rs.reduce((n,x)=>n+x.held,0),unknownSamples:rs.reduce((n,x)=>n+x.unknown,0),visibleNoPeer:rs.reduce((n,x)=>n+x.visibleNoPeer,0),heldNoPeer:rs.reduce((n,x)=>n+x.heldNoPeer,0),unknownNoPeer:rs.reduce((n,x)=>n+x.unknownNoPeer,0),outputsVisibleWithoutPeer:rs.filter(x=>x.visibleNoPeer>0).length,outputsHeldWithoutPeer:rs.filter(x=>x.heldNoPeer>0).length,reappearance:rs.reduce((n,x)=>n+x.reappearAfterUnknown,0),ownCustody:rs.filter(x=>x.ownCustody).length,ownSample:rs.filter(x=>x.ownSample).length,conservativeSustained:rs.filter(x=>x.bodyEffects.some(y=>y.effect==='sustained')).length,noOwnGrasp:rs.filter(x=>!x.ownCustody).length,noOffer:rs.filter(x=>!x.graspOffers).length,offerButNoAttempt:rs.filter(x=>x.graspOffers&&!x.graspAttempts).length,failedPaidGrasps:rs.reduce((n,x)=>n+x.failedPaidGrasps,0)});
const retained=long.continuityRecords.flatMap(x=>x.records),lateQueries=long.looseQueries.filter(q=>q.t>cutoff),lateOptions=lateQueries.flatMap(q=>{const m=menus.get(key([q.actor,q.t]));return q.options.filter(o=>m?.view.objects.some(v=>v.id===o.choice.action.targetId&&v.count>0)).map(o=>({actor:q.actor,t:q.t,selected:o.index===q.selected}));});
const lateRecovered=outputRows.filter(x=>x.originTick<=cutoff&&x.ownCustody?.at>short.final[0].elapsed).map(x=>({actor:x.origin.actor,output:x.origin.output,originAt:x.origin.at,custodyAt:x.ownCustody.at,delay:x.ownCustody.at-x.origin.at,sampledAt:x.ownSample?.at??null,bodyEffects:x.bodyEffects,unknownReappearances:x.reappearAfterUnknown}));
const out={checks,retainedMemory:{outputs:retained.length,segments:retained.reduce((n,r)=>n+r.segments.length,0),serializedBytes:Buffer.byteLength(JSON.stringify(retained)),maxSegments:Math.max(...retained.map(r=>r.segments.length))},lateNonemptyProcedure:{options:lateOptions.length,menus:new Set(lateOptions.map(x=>key([x.actor,x.t]))).size,selected:lateOptions.filter(x=>x.selected).length},lateRecovered,seed:long.site.ecologySeed,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),observations:long.continuitySamples.length,changes:changes.length,recordHash:hash(long.continuityRecords),total:summarize(outputRows),earlierOrigins:summarize(outputRows.filter(x=>x.originTick<=cutoff)),laterOrigins:summarize(outputRows.filter(x=>x.originTick>cutoff)),laterProcedureQueries:long.looseQueries.filter(q=>q.t>cutoff).length,laterReadinessQueries:long.readinessProcedures.filter(q=>q.q.t>cutoff).length,outputRows,ecologyValidation:long.ecologyValidation};
fs.writeFileSync(process.argv[4],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,outputRows:undefined},null,2));
