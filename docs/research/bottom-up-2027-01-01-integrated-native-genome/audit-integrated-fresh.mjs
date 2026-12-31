import fs from 'node:fs';import a from 'node:assert/strict';
import {attest,outcomes} from './fresh/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,key=x=>JSON.stringify(x);
const panel=read('fresh/fresh-panel.json'),out={sites:[],checks:0};
for(let i=0;i<panel.length;i++){
 const path='fresh/fresh-unified-shadow-'+i+'.json';if(!fs.existsSync(path)){out.sites.push({i,status:'pending'});continue;}
 const j=read(path);a.equal(j.seconds,[900,900,480,480][i]);a.deepEqual(j.site,panel[i]);a.equal(j.proofDiagnostics.length,0);out.checks+=3;
 const counts={},proposalCounts={},scores={},events=new Map(j.contacts.map(c=>[key(c.completion.token),c]));
 for(const c of j.contacts){const r=attest(c.actorId,c);inc(counts,'physical:'+(r?.effect??'unknown'));}
 for(const c of j.chainReceipts)inc(counts,'body:'+c.record.effect);
 for(const e of j.appraisalEvents)inc(counts,'appraisal:'+e.channel);
 a.equal(j.archiveForecasts.length,j.forecasts.length);out.checks++;
 for(let k=0;k<j.forecasts.length;k++){const f=j.forecasts[k],z=j.archiveForecasts[k];a.deepEqual(f.query,z.query);a.deepEqual(f.prediction,z.prediction.baseline);out.checks+=2;
  const c=events.get(key(f.token)),r=c&&attest(c.actorId,c);if(!r)continue;const y=outcomes.indexOf(r.effect);for(const [name,p] of [['recent',f.prediction.hierarchical.probabilities],['archive',z.prediction.consolidated.probabilities]]){const q=scores[name]??={n:0,brier:0};q.n++;q.brier+=p.reduce((s,x,k)=>s+(x-(k===y?1:0))**2,0)/p.length;}if(z.prediction.consolidated.archiveEvidence.length)inc(counts,'archive-influence');
 }
 for(const q of Object.values(scores))q.brier/=q.n;
 for(const q of j.proposals){a.equal(q.selected,0);a.deepEqual(q.actual,q.base.action);out.checks+=2;inc(proposalCounts,q.proposal.kind);}
 for(const q of j.agencyOffers){a.equal(q.activation,'shadow');a.deepEqual(q.actual,q.base.action);out.checks+=2;}
 const discrepancy=j.appraisalEvents.filter(e=>e.channel==='controlDiscrepancy');a.equal(discrepancy.length,j.agencyOnsets.length);out.checks++;
 for(const e of discrepancy)a(j.agencyOnsets.some(z=>z.actor===e.actor&&z.session===e.session&&z.epoch===e.epoch&&z.observedAt===e.proof.observedAt&&e.event==='episode:'+z.id));
 const fs0=new Map(j.frames.map(f=>[f.actor+':'+f.t,f]));
 for(const e of j.expressionObservations){const a0=fs0.get(e.peer+':'+(e.t-15)),a1=fs0.get(e.peer+':'+e.t);if(!a0||!a1){inc(counts,'expression-unqualified');continue;}const es=j.appraisalEvents.filter(r=>r.actor===e.peer&&r.at>a0.at&&r.at<=a1.at),truth=es.length===1?es[0].channel:null;if(e.result.reason==='tentative-own-pose-match')inc(counts,e.result.category===truth?'expression-match':'expression-wrong-or-unqualified');else inc(counts,'expression-abstain');}
 for(const e of j.socialObserved)inc(counts,e.contradiction?'social-observed-contradiction':'social-observed-custody');
 out.sites.push({i,status:'observed',seconds:j.seconds,decisions:j.decisions.length,contacts:j.contacts.length,counts,scores,proposalCounts,firstProposals:Object.fromEntries([...new Set(j.proposals.map(p=>p.proposal.kind))].map(k=>{const r=j.proposals.find(p=>p.proposal.kind===k);return[k,{actor:r.actor,t:r.t,base:r.base.action,offer:r.proposal.choice.action}]})),agencyOffers:j.agencyOffers.length,radialLearned:j.radialLearned.length,radialFull:j.radialFull.length,radialPrefix:j.radialPrefix.length,socialPredictions:j.socialPredictions.length,archiveStats:Object.fromEntries(Object.entries(j.archiveStats).map(([a,v])=>[a,v.stats])),final:j.bodySamples.filter(f=>f.t===j.seconds*60).map(s=>({actor:s.actor,body:s.body,position:s.position}))});
}
fs.writeFileSync('integrated-fresh-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
