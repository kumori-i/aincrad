import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createConsolidatingPredictor} from './consolidating-predictor.mjs';import {attest,outcomes} from './native-prediction-port.mjs';
const key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex');let checks=0;const out=[];
for(const file of process.argv.slice(3)){
 const j=JSON.parse(fs.readFileSync(file)),forecasts=new Map(j.forecasts.map(f=>[key(f.token),f])),contacts=new Map(j.contacts.map(c=>[key(c.completion.token),c])),log=new Map(j.archiveForecasts.map(f=>[key(f.token),f])),models=new Map(),counts={},scores={},influenced=[];
 const get=t=>{const k=key([t.actor,t.session,t.epoch]);if(!models.has(k))models.set(k,createConsolidatingPredictor(t.actor,t.session,t.epoch,outcomes,attest));return models.get(k);};
 const inc=(k,n=1)=>counts[k]=(counts[k]??0)+n,score=(k,p,y)=>{const s=scores[k]??={n:0,brier:0};s.n++;s.brier+=p.reduce((sum,v,i)=>sum+(v-Number(i===y))**2,0)/p.length;};
 for(const x of j.rows){const e=x.row,k=key(e.token),model=get(e.token);
  if(e.kind==='dispatch-return'&&forecasts.has(k)){const f=forecasts.get(k),p=model.predict(f.query),l=log.get(k);a.ok(l);a.deepEqual(l.query,f.query);a.deepEqual(l.prediction,p);a.deepEqual(p.baseline,f.prediction);checks+=4;inc('forecasts');
   const c=contacts.get(k),y=c?attest(c.actorId,c):null;if(!y){inc('unknown');continue;}
   const i=outcomes.indexOf(y.effect),b=p.baseline.hierarchical.probabilities,z=p.consolidated.probabilities,period=f.query.at>1440?'later':'initial';
   score('all:recent',b,i);score('all:archive',z,i);score(period+':recent',b,i);score(period+':archive',z,i);
   if(p.consolidated.archiveEvidence.length){
    inc('archiveInfluenced');inc(period+':archiveInfluenced');score('influenced:recent',b,i);score('influenced:archive',z,i);score(period+':influenced:recent',b,i);score(period+':influenced:archive',z,i);
    const ages=p.consolidated.archiveEvidence.map(ev=>{const r=model.inspectArchive().find(x=>x[5]===ev);a.ok(r&&r[6]<f.query.at);checks++;return f.query.at-r[6];});
    const err=v=>v.reduce((s,x,k)=>s+(x-Number(k===i))**2,0),delta=err(z)-err(b);inc(Math.abs(delta)<=1e-12?'equal':delta<0?'improved':'worsened');
    const modal=v=>v.filter(x=>x===Math.max(...v)).length===1?v.indexOf(Math.max(...v)):-1;
    influenced.push({actor:f.actorId,t:f.t,at:f.query.at,truth:y.effect,delta,oldestAge:Math.max(...ages),modalRecent:modal(b),modalArchive:modal(z),archiveEvents:p.consolidated.archiveEvidence});
   }
  }
  if(e.kind==='completion'&&contacts.has(k))model.receive(contacts.get(k));
 }
 a.equal(counts.forecasts,j.archiveForecasts.length);checks++;
 for(const s of Object.values(scores))s.brier/=s.n;
 const stats={};for(const [k,m] of models){const [actor,session,epoch]=JSON.parse(k),actual=j.archiveStats[actor];if(actual?.memory?.recent?.every(x=>x.session===session&&x.epoch===epoch)){a.deepEqual(m.inspect(),actual.memory.recent);a.deepEqual(m.inspectArchive(),actual.memory.archive);a.deepEqual(m.stats(),actual.stats);checks+=3;}stats[k]=m.stats();}
 out.push({seed:j.site.ecologySeed,seconds:j.seconds,counts,scores,stats,oldestInfluence:influenced.length?Math.max(...influenced.map(x=>x.oldestAge)):null,influencedHash:hash(influenced),influenced});
 console.log(JSON.stringify({seed:j.site.ecologySeed,seconds:j.seconds,counts,scores,stats,oldestInfluence:influenced.length?Math.max(...influenced.map(x=>x.oldestAge)):null}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,out,authority:false},null,2)+'\n');
