import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const ref=read('../native-appraisal-live/unified-unified-shadow-0.json'),j=read('unified-unified-shadow-0.json'),offline=read('../native-expression-observation/expression-results.json');
let checks=0;a.equal(j.seconds,480);a.deepEqual(j.site,ref.site);checks+=2;
const fields=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries','chainEnded','intentionEvents','proposals','waterEndpoints','waterFeedback','proofDiagnostics','contacts','hypotheses','moves','chainStats','learnerStats','appraisalEvents','appraisalEnded','appraisalStats'];const hashes={};
for(const f of fields){a.deepEqual(j[f],ref[f],f);hashes[f]=hash(j[f]);checks++;}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function norm(value){const q=structuredClone(value),ids=[];for(const n of q){a(n.discovery.changeMemory.ownerId===n.id&&uuid.test(n.discovery.changeMemory.worldId));ids.push(n.discovery.changeMemory.worldId);n.discovery.changeMemory.worldId='fresh-world-identity';checks++;}a.equal(new Set(ids).size,1);checks++;return q;}
a.deepEqual(norm(j.final),norm(ref.final));checks++;
a.deepEqual(j.expressionCalibrations,offline.ownCalibration);checks++;
const byActor={},reports=[],concernHypotheses=[],categories=new Set(['bodilyRelief','bodilyConcern','predictionSurprise']),frames=new Map(j.frames.map(f=>[f.actor+':'+f.t,f]));
for(const o of j.expressionObservations){
 const k=o.actor,c=byActor[k]??=( {} ),prev=frames.get(o.peer+':'+(o.t-15)),frame=frames.get(o.peer+':'+o.t);a(prev&&frame);checks++;
 const ev=j.appraisalEvents.filter(e=>e.actor===o.peer&&e.at>prev.at&&e.at<=frame.at),label=ev.length===1&&categories.has(ev[0].channel)?ev[0].channel:'mixed-or-unknown';
 inc(c,'visible-pose-change');inc(c,'actual:'+label);inc(c,'prediction:'+o.result.reason);
 if(o.result.reason==='tentative-own-pose-match')inc(c,o.result.category===label?'verified-match':'wrong-or-unqualified-match');
 if(label==='bodilyConcern')inc(c,'concern:'+o.result.reason);
 if(label==='bodilyConcern'||o.result.reason==='tentative-own-pose-match')reports.push({t:o.t,actor:o.actor,peer:o.peer,actual:label,result:o.result,deltaNorm:o.norm,validation:ev.map(e=>({channel:e.channel,event:e.event,at:e.at}))});
 if(o.hypothesis&&o.result.reason==='tentative-own-pose-match'&&o.result.category==='bodilyConcern'){
  const actual=label==='bodilyConcern'?j.chainReceipts.find(x=>x.record.actor===o.peer&&x.record.recognitionEvent===ev[0].proof.recognitionEvent)?.record:null;
  concernHypotheses.push({t:o.t,actor:o.actor,peer:o.peer,hypothesis:o.hypothesis,validation:actual?{source:actual.outputTarget,sampledAt:actual.sampledAt,recognizedAt:actual.recognizedAt}:null});
 }
}
for(const r of j.expressionCalibrations)inc(byActor[r.actor]??={},'own:'+r.category);
for(const actor of Object.keys(offline.byActor)){a.deepEqual(byActor[actor],offline.byActor[actor],actor);checks++;}
const priorReports=offline.reports.map(({ownCalibration,...x})=>x);a.deepEqual(reports,priorReports);checks++;
const report={checks,behaviorHash:hash(hashes),actualPoseMatches:reports.filter(x=>x.result.reason==='tentative-own-pose-match').length,byActor,stats:j.expressionStats,witnessCount:j.expressionWitnesses.length,concernHypotheses,reportHash:hash(reports)};
fs.writeFileSync('expression-live-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
