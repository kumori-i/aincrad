// Actual matched first native disagreement. Compare earlier histories,
// exact paid receipt and fixed personally observed sensory window.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const [adaptive,baseOnly,withheld,ordinary,offline]=process.argv.slice(3,8).map(x=>JSON.parse(fs.readFileSync(x)));let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),arms=[adaptive,baseOnly,withheld];
for(const [d,arm] of [[adaptive,'adaptive'],[baseOnly,'base-only'],[withheld,'rank-withheld']]){eq(d.site,ordinary.site);eq(d.expertArm,arm);eq(d.plannedSeconds,300);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);ok(d.disagreementChoices.length<=1);}
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','peerRouteQueries','appraisalEvents','spatialQueries','noveltyQueries','sampleQueries','needQueries','thermalQueries','jointChoices','peerAppearanceSelections','metabolicReceipts','authenticBodyFeedback','chainReceipts','socialPredictions','archiveForecasts'];
const prefixFor=(d,k,cut)=>d[k].filter(x=>x.t<cut&&(k!=='contacts'||x.endTick<cut));
const controlHashes={};for(const k of fields){const x=prefixFor(adaptive,k,18000);eq(x,prefixFor(withheld,k,18000),k+' controls');eq(x,prefixFor(ordinary,k,18000),k+' original baseline');controlHashes[k]=hash(x);}
const g=adaptive.disagreementChoices[0]??null;eq(baseOnly.disagreementChoices.length,adaptive.disagreementChoices.length);eq(withheld.disagreementChoices.length,adaptive.disagreementChoices.length);
const out=[];let gate=null;const matchedPre={};
if(g){
 for(const d of arms){const x=d.disagreementChoices[0];for(const k of ['actor','t','at','scope','base','expert','selection','ordinary'])eq(x[k],g[k],k);eq(x.activate,d===baseOnly);}
 eq(g.base.reason,'eligible-observation-pause');ok(g.expert.reason!=='eligible-observation-pause');ok(g.selection.selected!=='base');eq(g.actual,g.ordinary);eq(withheld.disagreementChoices[0].actual,g.ordinary);eq(baseOnly.disagreementChoices[0].actual,g.base.choice);
 const ref=offline.out.find(x=>x.seed===ordinary.site.ecologySeed&&x.band===ordinary.site.band);
 const prior=ref.scopes.find(x=>x.scope.actor===g.actor).opportunities.find(x=>x.t===g.t);
 if(prior){eq(prior.old,g.base);eq(prior.next,g.expert);eq(prior.selection,g.selection);}
 for(const k of fields){const x=prefixFor(adaptive,k,g.t);eq(x,prefixFor(baseOnly,k,g.t),k+' pre gate');eq(x,prefixFor(ordinary,k,g.t),k+' original pre gate');matchedPre[k]=hash(x);}
 for(const d of arms){
  const live=d.sensoryExpertLive.find(x=>same(x.scope,g.scope));ok(live);
  const x=live.queries.find(z=>z.t===g.t);ok(x);eq(x.selection,g.selection);
  const refLive=adaptive.sensoryExpertLive.find(x=>same(x.scope,g.scope));eq(live.calibration.filter(z=>z.recognizedTick<g.t),refLive.calibration.filter(z=>z.recognizedTick<g.t));eq(live.queries.filter(z=>z.t<g.t),refLive.queries.filter(z=>z.t<g.t));
  const choice=d.disagreementChoices[0],m=d.menus.find(z=>z.view.actor===g.actor&&z.t===g.t);ok(m);eq(m.actual,choice.actual);eq(m.actualMatch,true);
  const reqs=d.rows.filter(x=>x.actorId===g.actor&&x.t===g.t&&x.row.kind==='request');eq(reqs.length,1);const req=reqs[0],rs=d.rows.filter(x=>same(x.row.token,req.row.token)),disp=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');ok(disp&&disp.row.admitted&&!disp.row.threw&&end);eq(disp.row.normalizedRequest,choice.actual);eq(end.row.request,choice.actual);eq(end.row.token,req.row.token);ok(end.row.result.durationSeconds>0);
  if(d===baseOnly){eq(end.row.result.code,'WAITED');eq(end.row.result.ok,true);ok(end.row.result.durationSeconds<=5+1/60+1e-8);}
  const port=d.observedChangeLive.find(x=>same(x.scope,g.scope));ok(port);
  const start=g.t,stop=start+300,frames=d.frames.filter(x=>x.actor===g.actor&&x.t>start&&x.t<=stop&&x.epoch===g.scope.epoch&&x.scene===g.scope.scene&&x.awake),witnesses=port.witnesses.filter(x=>x.begin>=start&&x.end<=stop);eq(frames.length,20);ok(frames.every((x,i)=>!i||x.t-frames[i-1].t===15));
  const exposure=d.interventionLive.find(x=>same(x.scope,g.scope))?.records.filter(x=>x.record.decisionTick===g.t)??[];
  // Private information outcome must be admitted only after actual native completion.
  for(const z of exposure){eq(z.record.recognizedTick,end.t);eq(z.record.action,choice.actual.type);eq(z.record.eventOccurred,port.witnesses.some(w=>w.begin>=g.t&&w.end<=g.t+z.horizon));}
  out.push({arm:d.expertArm,actual:choice.actual,paid:{code:end.row.result.code,ok:end.row.result.ok,elapsed:end.row.result.durationSeconds,endTick:end.t,endAt:end.row.end.at},window:{frames:frames.length,visible:frames.filter(x=>!!x.peer?.id).length,witnesses},exposure,laterWitnesses:port.witnesses.filter(x=>x.begin>=stop).length,bodyAfter:d.bodySamples.find(x=>x.actor===g.actor&&x.t>=stop)?.body??null});
 }
 eq(out[0].window,out[2].window);eq(out[0].paid,out[2].paid);gate={actor:g.actor,t:g.t,scope:g.scope,base:g.base,expert:g.expert,selection:g.selection,ordinary:g.ordinary,preidentifiedOffline:!!prior};
}
const result={checks,authority:'first genuine context-disagreement observation pause only',seed:ordinary.site.ecologySeed,gate,controlHashes,matchedPre,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:result.seed,gate,out}));
