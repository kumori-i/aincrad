import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {classifyTypedOutcome} from '../native-genome-lifecycle/typed-outcome.mjs';import {cue} from '../native-genome-lifecycle/peer-cue.mjs';import {expectOutputCue} from './output-cue-expectation.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=x=>JSON.stringify(x),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const base=read('../native-opportunity-enriched/unified-unified-shadow-0.json');
let checks=0;const results=[];
function samples(j,limit){
 const byToken=new Map();for(const x of j.rows.filter(x=>x.t<=limit)){const k=key(x.row.token);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(x);}
 const ac=j.contacts.filter(c=>c.endTick<=limit).map(c=>({c,p:classifyTypedOutcome(c.actorId,c)})).filter(x=>x.p.ok&&['material-detached','custody-acquired'].includes(x.p.effect));
 const records=j.chainReceipts.filter(x=>x.t<=limit).map(x=>x.record),out=[];
 for(const rs of byToken.values()){
  const e=rs.find(x=>x.row.kind==='completion'&&x.row.request?.type==='sample'&&x.row.result?.ok&&x.row.result.code==='SWALLOWED'),b=rs.find(x=>x.row.kind==='request'),d=rs.find(x=>x.row.kind==='dispatch-return');
  if(!e)continue;
  a(b&&d&&d.row.admitted&&!d.row.threw&&e.row.link==='exact-active-or-synchronous-request'&&e.row.result.durationSeconds>0);checks++;
  const actor=e.actorId,token=e.row.token,target=e.row.request.targetId,prior=ac.filter(x=>x.c.actorId===actor&&x.c.completion.token.session===token.session&&x.c.completion.token.epoch===token.epoch&&x.c.endTick<b.t&&(x.p.effect==='material-detached'?x.p.successor:x.p.heldTarget)===target).at(-1);
  const observed=records.filter(r=>r.actor===actor&&r.session===token.session&&r.epoch===token.epoch&&r.secondEvent===e.row.eventId&&r.ingestionId===e.row.result.ingestionId&&r.outputTarget===target);
  if(observed.length){a(observed.every(r=>r.recognizedAt>e.row.end.at&&r.sampledAt===e.row.end.at));checks++}
  let query=null,expectation=null;
  if(prior){const p=prior.p,o=p.effect==='material-detached'?p.evidence.successor:p.evidence.sourceAfter;query={actor,session:token.session,epoch:token.epoch,scene:b.row.start.scene,sourceTarget:p.request.targetId,outputTarget:target,outputCue:cue(o),at:b.row.start.at};expectation=expectOutputCue(query,records);if(expectation){a(expectation.sources.every(s=>s.source!==query.sourceTarget));checks++;}}
  const harm=observed.some(r=>r.effect==='discomfort'||r.pain!=='none'),relief=observed.some(r=>r.effect==='sustained'||r.effect==='water relief');
  out.push({actor,target,t:b.t,end:e.t,at:b.row.start.at,sampledAt:e.row.end.at,event:e.row.eventId,ingestionId:e.row.result.ingestionId,query,expectation,observed:observed.map(r=>({at:r.recognizedAt,effect:r.effect,pain:r.pain,feedback:r.feedbackId})),harm,relief});
 }
 return out.sort((a,b)=>a.t-b.t);
}
const ref=samples(base,28800);
for(const law of ['apple','berry']){
 const p=law+'-law/unified-unified-shadow-0.json';
 if(!fs.existsSync(p)){results.push({law,status:'pending'});continue}
 const j=read(p);a.equal(j.seconds,480);a.deepEqual(j.site,base.site);a.equal(j.proofDiagnostics.length,0);checks+=3;
 a.deepEqual(j.frames[0],base.frames[0]);a.deepEqual(j.frames[1],base.frames[1]);checks+=2;
 const sl=samples(j,28800),first=sl[0],refFirst=ref[0];a(first&&refFirst);
 const k=first.t<refFirst.t?first.t:refFirst.t;
 a.deepEqual(j.decisions.filter(r=>r.t<k),base.decisions.filter(r=>r.t<k));checks++;
 const stats={};for(const x of sl){inc(stats,'samples');inc(stats,x.harm?'observed-harm':x.relief?'observed-relief-no-harm-recorded':'no-certified-feedback');if(x.harm&&x.relief)inc(stats,'both-relief-and-harm');
  if(x.expectation){inc(stats,'hypothesis:'+x.expectation.status);if(x.expectation.harmSources)inc(stats,'later-matching-after-other-source-harm');if(x.expectation.harmSources&&x.harm)inc(stats,'later-matching-observed-harm');}
 }
 const harm=j.chainReceipts.filter(x=>x.record.effect==='discomfort'||x.record.pain!=='none');
 const summary={law,status:'complete',site:j.site,samples:sl.length,referenceSamples:ref.length,firstSampleMatches: first.actor===refFirst.actor&&first.target===refFirst.target&&first.t===refFirst.t,firstSample:{actor:first.actor,target:first.target,t:first.t},stats,firstHarm:harm[0]??null,harmByCue:{},sampleEvents:sl,inputHash:hash({contacts:j.contacts,rows:j.rows,chainReceipts:j.chainReceipts}),learnerStats:j.learnerStats};
 for(const x of harm)inc(summary.harmByCue,x.record.outputCue);
 results.push(summary);
}
const report={checks,baseline:{samples:ref.length,harm:ref.filter(x=>x.harm).length,relief:ref.filter(x=>x.relief).length},results};fs.writeFileSync('variation-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({checks,baseline:report.baseline,results:results.map(r=>({...r,sampleEvents:undefined,learnerStats:undefined}))},null,2));
