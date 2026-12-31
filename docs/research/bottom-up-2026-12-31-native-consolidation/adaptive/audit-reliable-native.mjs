import fs from 'node:fs';import a from 'node:assert/strict';import {createReliableConsolidation} from './reliable-consolidation.mjs';import {outcomes,attest} from '../../native-local-contact/native/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),key=x=>JSON.stringify(x),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,bytes=x=>Buffer.byteLength(JSON.stringify(x),'utf8');
const report={sites:[],checks:0};
for(const site of [0,1]){
 const j=read(site===0?'../../native-local-contact/native/unified-unified-shadow-0.json':'../../native-local-contact/holdout/unified-unified-shadow-1.json'),forecasts=new Map(j.forecasts.map(f=>[key(f.token),f])),contacts=new Map(j.contacts.map(c=>[key(c.completion.token),c])),models=new Map(),accepted=new Map(),counts={},metrics={},cases=[];
 const get=t=>{const k=key([t.actor,t.session,t.epoch]);if(!models.has(k))models.set(k,{scope:t,model:createReliableConsolidation(t.actor,t.session,t.epoch,outcomes,attest)});return models.get(k).model};
 const score=(name,p,y)=>{const m=metrics[name]??={n:0,brier:0};m.n++;m.brier+=p.reduce((s,x,i)=>s+(x-(i===y?1:0))**2,0)/p.length;};
 for(const x of j.rows){
  const e=x.row,k=key(e.token),model=get(e.token);
  if(e.kind==='dispatch-return'&&forecasts.has(k)){
   const f=forecasts.get(k),p=model.predict(f.query);a(p);a.deepEqual(p.baseline,f.prediction);report.checks+=2;inc(counts,'exact-native-forecast');
   const c=contacts.get(k),r=c?attest(c.actorId,c):null;if(!r){inc(counts,'unscored');continue;}
   const y=outcomes.indexOf(r.effect),base=p.baseline.hierarchical.probabilities,next=p.consolidated.probabilities,archive=model.stats().archived;
   const groups=['all',archive?'after-archive':'before-archive'];if(p.consolidated.archiveEvidence.length)groups.push('archive-influences');
   for(const g of groups){score(g+':recent',base,y);score(g+':consolidated',next,y);score(g+':reliable',p.reliable.probabilities,y);}
   let error=ps=>ps.reduce((s,x,i)=>s+(x-(i===y?1:0))**2,0);const b=error(base),z=error(next);
   if(Math.abs(b-z)<=1e-12)inc(counts,'equal');else inc(counts,z<b?'improved':'worsened');
   if(p.consolidated.archiveEvidence.length)cases.push({actor:f.actorId,t:f.t,query:f.query,effect:r.effect,base,next,archiveEvents:p.consolidated.archiveEvidence,reliable:p.reliable,brierDelta:(z-b)/outcomes.length});
  }
  if(e.kind==='completion'&&contacts.has(k)){const c=contacts.get(k),truth=attest(c.actorId,c),r=model.receive(c);
   if(r){a(truth);a.deepEqual(r,truth);accepted.set(r.actor+':'+r.event,r);inc(counts,'accepted');report.checks+=2;}else {a.equal(truth,null);report.checks++;}
  }
 }
 for(const m of Object.values(metrics))m.brier/=m.n;
 const mem=[...models.values()].map(({scope,model})=>{const archive=model.inspectArchive(),recent=model.inspect(),raw=archive.map(r=>accepted.get(scope.actor+':'+r[5]));a(raw.every(Boolean));report.checks++;return {actor:scope.actor,stats:model.stats(),archiveBytes:bytes(archive),rawEquivalentBytes:bytes(raw),rawRecentBytes:bytes(recent),totalCompactBytes:bytes(recent)+bytes(archive),totalRawEquivalentBytes:bytes([...raw,...recent])};});
 report.sites.push({site,counts,metrics,mem,cases});
}
fs.writeFileSync('reliable-native-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({checks:report.checks,sites:report.sites.map(({cases,...x})=>({...x,archiveInfluenced:cases.length}))},null,2));
