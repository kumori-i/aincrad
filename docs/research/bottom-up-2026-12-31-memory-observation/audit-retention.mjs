import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createRetainedPredictor} from './retained-predictor.mjs';import {outcomes,attest} from './native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const panels=[
 ...[0,1].map(i=>({cohort:'mixed-calibration',i,path:'../native-body-live/extended-shadow-'+i+'.json'})),
 ...[0,1,2].map(i=>({cohort:'original-fresh',i,path:'../native-body-live/fresh-intent-withheld-'+i+'.json'})),
 {cohort:'repaired-host',i:3,path:'../native-boundary-repair/fresh-intent-withheld-3.json'},
 ...[0,1].map(i=>({cohort:'unified-sparse',i,path:'../native-unified/unified-unified-shadow-'+i+'.json'})),
 ...[0,1].map(i=>({cohort:'unified-enriched',i,path:'../native-opportunity-enriched/unified-unified-shadow-'+i+'.json'}))
],policies=['recent64','consolidated64','recent256'],runs=[];let checks=0;
const loss=(p,k)=>-Math.log(p[k]),brier=(p,k)=>p.reduce((s,x,i)=>s+(x-Number(i===k))**2,0);
for(const {cohort,i,path} of panels){
 if(!fs.existsSync(path)){runs.push({cohort,i,status:'not-yet-run'});continue}
 const j=read(path),models=new Map(),contacts=j.contacts.slice().sort((a,b)=>a.endTick-b.endTick),cert=new Map(j.contacts.map(c=>[JSON.stringify(c.completion.token),attest(c.actorId,c)])),stats={},comparisons=[],sums=Object.fromEntries(policies.map(p=>[p,{n:0,logLoss:0,brier:0}])),retainedReturn={n:0,better:0,worse:0,tie:0,baselineLoss:0,consolidatedLoss:0};let ci=0;
 a.equal(j.seconds,960);a.equal(j.proofDiagnostics.length,0);checks+=2;
 function get(q){const k=JSON.stringify([q.actor,q.session,q.epoch]);if(!models.has(k))models.set(k,Object.fromEntries(policies.map(p=>[p,createRetainedPredictor(q.actor,q.session,q.epoch,outcomes,attest,p)])));return models.get(k);}
 for(const f of j.forecasts){
  const q=f.query;while(ci<contacts.length&&contacts[ci].endTick<f.t){const c=contacts[ci++],t=c.completion.token,m=get(t),expected=attest(c.actorId,c);for(const p of policies){a.deepEqual(m[p].receive(c),expected);checks++;const s=m[p].stats();a(s.recent+s.anchors<=s.cap);checks++;}}
  const m=get(q),pred=Object.fromEntries(policies.map(p=>[p,m[p].predict(q)]));a.deepEqual(pred.recent64,f.prediction);checks++;
  const r=cert.get(JSON.stringify(f.token));if(!r){inc(stats,'unknownForecast');continue;}
  const k=outcomes.indexOf(r.effect);a(k>=0);checks++;inc(stats,'scored');
  const l=Object.fromEntries(policies.map(p=>[p,loss(pred[p].hierarchical.probabilities,k)]));
  for(const p of policies){const s=sums[p],pr=pred[p].hierarchical.probabilities;s.n++;s.logLoss+=l[p];s.brier+=brier(pr,k);}
  const diff=l.recent64-l.consolidated64,diff256=l.recent64-l.recent256;
  inc(stats,'consolidated:'+(diff>1e-12?'better':diff< -1e-12?'worse':'tie'));inc(stats,'expanded:'+(diff256>1e-12?'better':diff256< -1e-12?'worse':'tie'));
  const novel=m.consolidated64.inspect().filter(x=>!m.recent64.inspect().some(y=>y.event===x.event)&&x.cue===q.cue&&x.motor===q.motor&&x.scene===q.scene&&x.target!==q.target&&x.at<q.at);
  if(pred.recent64.hierarchical.specificCount===0&&pred.consolidated64.hierarchical.specificCount>0){
   a(novel.length>0);checks++;retainedReturn.n++;retainedReturn.baselineLoss+=l.recent64;retainedReturn.consolidatedLoss+=l.consolidated64;
   retainedReturn[diff>1e-12?'better':diff< -1e-12?'worse':'tie']++;
   comparisons.push({t:f.t,actor:q.actor,target:q.target,cue:q.cue,motor:q.motor,actual:r.effect,baseline:pred.recent64.hierarchical.probabilities,consolidated:pred.consolidated64.hierarchical.probabilities,olderEvents:novel.map(x=>({event:x.event,at:x.at,target:x.target,effect:x.effect}))});
  }
 }
 for(const s of Object.values(sums))if(s.n){s.logLoss/=s.n;s.brier/=s.n;}
 if(retainedReturn.n){retainedReturn.baselineLoss/=retainedReturn.n;retainedReturn.consolidatedLoss/=retainedReturn.n;}
 const mem=[...models.entries()].map(([scope,m])=>({scope,policies:Object.fromEntries(policies.map(p=>[p,m[p].stats()]))}));
 runs.push({cohort,i,status:'audited',stats,sums,retainedReturn,firstReturn:comparisons[0]??null,returnHash:hash(comparisons),inputHash:hash({forecasts:j.forecasts,contacts:j.contacts}),memory:mem});
}
const total={};for(const r of runs.filter(r=>r.status==='audited')){const g=total[r.cohort]??(total[r.cohort]={scored:0,logLoss:Object.fromEntries(policies.map(p=>[p,0])),brier:Object.fromEntries(policies.map(p=>[p,0])),returns:0});const n=r.stats.scored??0;g.scored+=n;g.returns+=r.retainedReturn.n;for(const p of policies){g.logLoss[p]+=r.sums[p].logLoss*n;g.brier[p]+=r.sums[p].brier*n;}}
for(const g of Object.values(total))if(g.scored)for(const p of policies){g.logLoss[p]/=g.scored;g.brier[p]/=g.scored;}
const out={checks,total,runs};fs.writeFileSync('retention-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,total,runs:runs.map(r=>({cohort:r.cohort,i:r.i,status:r.status,stats:r.stats,retainedReturn:r.retainedReturn}))},null,2));
