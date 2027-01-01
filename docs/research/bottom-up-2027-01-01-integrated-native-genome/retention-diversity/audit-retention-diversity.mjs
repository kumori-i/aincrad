import fs from 'node:fs';import a from 'node:assert/strict';
import {createRetentionPredictor} from './retention-diversity.mjs';
import {createConsolidatingPredictor} from './consolidating-predictor.mjs';
import {outcomes,attest,fromStart} from './native-prediction-port.mjs';
const paths={active:'../native-adaptive-use/fresh/habitat-attention-memory-active-1.json',withheld:'../native-adaptive-use/fresh/habitat-attention-memory-withheld-1.json',natural:'../native-natural-life/fresh/habitat-natural-life-1.json'},modes=process.argv.slice(2),limits=[8,16,128],read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k)=>o[k]=(o[k]??0)+1;
if(!modes.length)modes.push('active','withheld','natural');
const score=(p,e)=>p.reduce((s,v,i)=>s+(v-(outcomes[i]===e?1:0))**2,0)/p.length;
const summarize=rows=>({n:rows.length,archiveFifo:rows.filter(x=>x.fifoEvidence>0).length,archiveDiverse:rows.filter(x=>x.diverseEvidence>0).length,differ:rows.filter(x=>x.differ).length,improved:rows.filter(x=>x.diverse<x.fifo-1e-12).length,degraded:rows.filter(x=>x.diverse>x.fifo+1e-12).length,baseline:rows.length?rows.reduce((s,x)=>s+x.baseline,0)/rows.length:null,fifo:rows.length?rows.reduce((s,x)=>s+x.fifo,0)/rows.length:null,diverse:rows.length?rows.reduce((s,x)=>s+x.diverse,0)/rows.length:null});
let checks=0;const results={};
for(const mode of modes){
 const j=read(paths[mode]),cutoff=mode==='natural'?480*60:-1,models=new Map(),counts={},comparisons=Object.fromEntries(limits.map(l=>[l,[]]));
 for(const c of [...j.contacts].sort((x,y)=>x.t-y.t)){
  const q=fromStart(c);if(!q){if(c.t>cutoff)inc(counts,'unqualified-start');continue;}
  const id=JSON.stringify([q.actor,q.session,q.epoch]);if(!models.has(id)){
   const args=[q.actor,q.session,q.epoch,outcomes,attest],canonical=createConsolidatingPredictor(...args);
   models.set(id,{canonical,alternatives:Object.fromEntries(limits.map(limit=>[limit,{fifo:createRetentionPredictor(...args,{limit,policy:'fifo'}),diverse:createRetentionPredictor(...args,{limit,policy:'diverse'})}]))});
  }
  const m=models.get(id),expected=m.canonical.predict(q),p=Object.fromEntries(limits.map(l=>[l,Object.fromEntries(['fifo','diverse'].map(k=>[k,m.alternatives[l][k].predict(q)]))]));
  a.deepEqual(p[128].fifo,expected);checks++;
  const r=attest(q.actor,c),accepted=m.canonical.receive(c);
  for(const l of limits)for(const k of ['fifo','diverse']){
   const x=m.alternatives[l][k],res=x.receive(c);a.deepEqual(res,accepted);a(x.stats().archived<=l);
   a.deepEqual(x.inspect(),m.canonical.inspect());checks+=3;
  }
  a.deepEqual(m.alternatives[128].fifo.inspectArchive(),m.canonical.inspectArchive());checks++;
  if(c.t<=cutoff)continue;
  if(!r){inc(counts,'unknown-outcome');continue;}
  inc(counts,r.effect);
  for(const l of limits){
   const f=p[l].fifo,d=p[l].diverse;a.deepEqual(f.baseline,d.baseline);checks++;
   const x={t:c.t,actor:q.actor,effect:r.effect,fifoEvidence:f.consolidated.archiveEvidence.length,diverseEvidence:d.consolidated.archiveEvidence.length,differ:JSON.stringify(f.consolidated.probabilities)!==JSON.stringify(d.consolidated.probabilities),baseline:score(f.baseline.hierarchical.probabilities,r.effect),fifo:score(f.consolidated.probabilities,r.effect),diverse:score(d.consolidated.probabilities,r.effect)};
   comparisons[l].push(x);
  }
 }
 results[mode]={cutoff,counts,stats:Object.fromEntries([...models].map(([id,m])=>[id,Object.fromEntries(limits.map(l=>[l,Object.fromEntries(['fifo','diverse'].map(k=>[k,m.alternatives[l][k].stats()]))]))])),comparisons:Object.fromEntries(limits.map(l=>[l,{all:summarize(comparisons[l]),byEffect:Object.fromEntries(outcomes.map(e=>[e,summarize(comparisons[l].filter(x=>x.effect===e))])),changed:comparisons[l].filter(x=>x.differ)}]))};
}
const out={checks,results};fs.writeFileSync('retention-diversity-'+modes.join('-')+'.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,results:Object.fromEntries(Object.entries(results).map(([k,r])=>[k,{counts:r.counts,comparisons:Object.fromEntries(limits.map(l=>[l,r.comparisons[l].all]))}]))},null,2));
