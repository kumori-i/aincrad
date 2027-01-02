// Chronological actual native replayer of the inherited timed evidence
// port. Independent physical receipt + sensory outcome checks; compare
// the previously frozen all-paid expert analysis only on identical novel
// scored queries. Read-only; no actual behavior dispatch.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {createOwnTimedExpertWindow} from './host/own-timed-expert-window.mjs';
const [out,tracePath,directPath,expertPath]=process.argv.slice(2);
const d=JSON.parse(zlib.gunzipSync(fs.readFileSync(tracePath)));
const [direct]=JSON.parse(fs.readFileSync(directPath)),[reference]=JSON.parse(fs.readFileSync(expertPath));
a.equal(d.rawSha256,direct.rawSha256);a.equal(d.rawSha256,reference.rawSha256);a.equal(d.site.ecologySeed,direct.seed);
const key=x=>JSON.stringify(x),same=(a,b)=>key(a)===key(b),names=['censor-aware','positive-only'],sq=(p,y)=>(p-Number(y))**2;
const paid=new Map(d.metabolicReceipts.map(x=>[key([x.receipt.token,x.event]),x])),requests=new Map(),queryMap=new Map(),frames=new Map(),feedback=new Map();
for(const x of d.rows){const k=key(x.row.token);if(!requests.has(k))requests.set(k,[]);requests.get(k).push(x);}
for(const x of d.delayQueries)queryMap.set(key([x.scope,x.t,x.target]),x);
for(const x of d.frames){const k=key([x.actor,x.t]);a.ok(!frames.has(k));frames.set(k,x);}
for(const x of d.authenticBodyFeedback){const k=key([x.actor,x.epoch,x.feedback.ingestionId]);if(!feedback.has(k))feedback.set(k,[]);feedback.get(k).push(x);}
const groups=new Map();let verifiedPhysical=0,verifiedLabels=0,clockLabelDifferences=0;
for(const x of direct.ledger.filter(x=>x.positiveOnly!==null)){
 const r=paid.get(x.receipt),q=queryMap.get(key([x.scope,x.t,x.target]));a.ok(r&&q);a.equal(r.actor,x.actor);a.equal(r.receipt.token.session,x.scope.session);a.equal(r.receipt.token.epoch,x.scope.epoch);a.equal(r.request.type,'sample');a.equal(r.request.targetId,x.target);a.equal(r.t,x.completionTick);a.equal(r.receipt.end.at,x.paidAt);
 const rows=requests.get(key(r.receipt.token)),req=rows.find(y=>y.row.kind==='request'),dispatch=rows.find(y=>y.row.kind==='dispatch-return'),complete=rows.find(y=>y.row.kind==='completion'&&y.row.eventId===r.event);
 a.ok(req&&dispatch&&complete);a.equal(req.t,x.t);a.equal(dispatch.row.admitted,true);a.equal(dispatch.row.threw,false);a.deepEqual(dispatch.row.normalizedRequest,r.request);a.deepEqual(complete.row,r.receipt);a.ok(r.receipt.result.ok&&r.receipt.result.durationSeconds>0&&r.receipt.result.durationSeconds<=r.receipt.end.at-req.row.start.at+1e-8);
 const snap=d.goalSnapshots.find(y=>y.actor===x.actor&&y.epoch===x.scope.epoch&&y.scene===x.scope.scene&&y.phase==='decision'&&y.t===x.t&&same(y.action,r.request));a.ok(snap&&snap.inventory.includes(x.target));a.deepEqual(snap.body,q.body);
 const horizon=x.horizon*60,end=x.completionTick+horizon,fs=(feedback.get(key([x.actor,x.scope.epoch,r.receipt.result.ingestionId]))??[]).filter(y=>y.authentic&&y.feedback.actionId===r.event&&y.feedback.objectId===x.target&&y.feedback.at>r.receipt.end.at&&y.t>=x.completionTick&&y.feedback[x.channel]==='easing'&&y.feedback.effect!=='discomfort'&&y.feedback.pain==='none');
 const label=fs.some(y=>y.feedback.at-r.receipt.end.at<=x.horizon+1e-6),clockLabel=fs.some(y=>y.t<=end);
 a.equal(label,x.actualRecognizedByHorizon);a.ok(x.paidAt+x.horizon<=d.seconds+1e-6);verifiedPhysical++;verifiedLabels++;if(label!==clockLabel)clockLabelDifferences++;
 // Sensor frames are actually sampled each 15 native ticks. Missing frame,
 // changed scope or changed epoch yields unknown. Awake-only is a separate
 // conservative diagnostic, never a retrospective change to the frozen test.
 let covered=0,expected=0,sleeping=0;
 for(let t=Math.ceil(x.completionTick/15)*15;t<=end;t+=15){expected++;const z=frames.get(key([x.actor,t]));if(z&&z.epoch===x.scope.epoch&&z.scene===x.scope.scene){covered++;if(!z.awake)sleeping++;}}
 const source=key([x.t,x.target,x.channel,x.horizon]),event={x,r,source,horizon,end,label:clockLabel,covered,expected,sleeping,forecasts:[{name:names[0],context:x.representation,p:x.local,count:x.localDistinct},{name:names[1],context:x.representation,p:x.positiveOnly,count:x.positiveOnlyDistinct}]};
 const k=key([x.scope,x.channel,x.horizon]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(event);
}
const referenceByKey=new Map(reference.ledger.map(x=>[key([x.scope,x.channel,x.horizon,x.t,x.source]),x]));
const reports=[];
for(const mode of ['recorded','awake-only']){
 const stats={offers:0,novel:0,pairedNovel:0,opened:0,overlaps:0,complete:0,incomplete:0,scopeGaps:0,sleepingGaps:0,notMaturedAtLast:0,novelSwitches:0,novelDifferentFromFrozen:0,novelNeed:0,novelNeedSwitches:0,baseSum:0,positiveOnlySum:0,adaptiveSum:0,needBaseSum:0,needPositiveSum:0,needAdaptiveSum:0,pairedRecords:0};
 const ledger=[];
 for(const rows of groups.values()){
  rows.sort((a,b)=>a.x.t-b.x.t||a.x.completionTick-b.x.completionTick);
  const {scope}=rows[0].x,H=rows[0].horizon;
  let authorized=null,active=null;
  // The replay separately verifies native evidence above; these exact
  // attestors accept only authorized stream events, not a caller's label.
  const ports=Object.fromEntries(['forecast','paid','coverage'].map(k=>[k,(_,r,context)=>authorized?.kind===k&&same(r,authorized.record)&&same(context,authorized.context)?r:null]));
  const m=createOwnTimedExpertWindow(scope,H,names,ports);
  const call=(kind,record,context)=>{authorized={kind,record,context};try{return m[kind==='coverage'?'resolve':kind](record);}finally{authorized=null;}};
  const mature=(through,deliveryFloor=-1)=>{if(!active||active.e.end>through)return;
   const {e,p,q}=active,scopeGap=e.covered!==e.expected,sleepGap=mode==='awake-only'&&e.sleeping>0,complete=!scopeGap&&!sleepGap;
   const r={...scope,source:e.source,receipt:p.receipt,startTick:p.startTick,recognizedTick:e.end,deliveredAt:Math.max(e.end,deliveryFloor),complete,eventOccurred:complete?e.label:null,authority:false};
   const context={forecast:q,paid:p,endTick:e.end},z=call('coverage',r,context);
   a.equal(z.reason,complete?'retained-own-expert-calibration':'incomplete-window-unscored');stats[complete?'complete':'incomplete']++;if(scopeGap)stats.scopeGaps++;if(sleepGap)stats.sleepingGaps++;active=null;
  };
  let lastCompletion=-1;
  for(const e of rows){const {x}=e;a.ok(x.t>=lastCompletion);
   // Only strictly earlier full windows may inform a forecast. If a
   // window ends exactly at this query, resolve it afterward.
   mature(x.t-1);const q={...scope,t:x.t,source:e.source,authority:false,observed:true,forecasts:e.forecasts},z=call('forecast',q,null);
   a.ok(names.includes(z.selected)&&Number.isFinite(z.p));stats.offers++;
   if(x.novel!==false){
    const ref=referenceByKey.get(key([scope,x.channel,x.horizon,x.t,x.receipt]));a.ok(ref);a.equal(ref.actual,x.actualRecognizedByHorizon);stats.novel++;stats.pairedNovel++;stats.pairedRecords++;
    if(z.selected!==names[0])stats.novelSwitches++;if(z.selected!==ref.selected||z.p!==ref.p)stats.novelDifferentFromFrozen++;
    stats.baseSum+=sq(x.local,e.label);stats.positiveOnlySum+=sq(x.positiveOnly,e.label);stats.adaptiveSum+=sq(z.p,e.label);
    if(x.currentNeed){stats.novelNeed++;stats.novelNeedSwitches+=Number(z.selected!==names[0]);stats.needBaseSum+=sq(x.local,e.label);stats.needPositiveSum+=sq(x.positiveOnly,e.label);stats.needAdaptiveSum+=sq(z.p,e.label);}
    ledger.push({scope,channel:x.channel,horizon:x.horizon,t:x.t,target:x.target,receipt:x.receipt,selected:z.selected,p:z.p,frozenSelected:ref.selected,frozenP:ref.p,actual:e.label,priorRecords:m.inspect().history.length,currentNeed:x.currentNeed});
   }
   // Paid receipt arrives only at actual physical completion; an old
   // window can mature after the new query yet before this new receipt.
   mature(x.completionTick,x.t);
   const p={...scope,source:e.source,receipt:x.receipt,forecastTick:x.t,startTick:x.completionTick,admitted:true,paid:e.r.receipt.result.durationSeconds,authority:false};
   const b=call('paid',p,q);
   if(active){a.equal(b.reason,'overlapping-or-unresolved-window');stats.overlaps++;}
   else{a.equal(b.reason,'opened-paid-observation-window');stats.opened++;active={e,p,q};}
   lastCompletion=x.completionTick;
  }
  if(active)stats.notMaturedAtLast++;
  m.close();a.equal(m.inspect().history.length,0);
 }
 for(const [k,sum] of [['baseBrier','baseSum'],['positiveOnlyBrier','positiveOnlySum'],['adaptiveBrier','adaptiveSum']])stats[k]=stats[sum]/stats.novel;
 for(const [k,sum] of [['needBaseBrier','needBaseSum'],['needPositiveBrier','needPositiveSum'],['needAdaptiveBrier','needAdaptiveSum']])stats[k]=stats.novelNeed?stats[sum]/stats.novelNeed:null;
 a.equal(stats.novel,reference.stats.paired);
 reports.push({mode,stats,ledger});console.log(JSON.stringify({seed:d.site.ecologySeed,mode,verifiedPhysical,verifiedLabels,clockLabelDifferences,stats},null,2));
}
fs.writeFileSync(out,JSON.stringify({seed:d.site.ecologySeed,rawSha256:d.rawSha256,verifiedPhysical,verifiedLabels,clockLabelDifferences,reports},null,2)+'\n');
