import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createConsolidatingPredictor} from './consolidating-predictor.mjs';import {attest,outcomes} from './live/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const ref=read('../native-local-contact/holdout/unified-unified-shadow-1.json'),j=read('live/unified-unified-shadow-1.json'),cut=54000;
let checks=0;a.equal(j.seconds,900);a.deepEqual(j.site,ref.site);a.equal(j.proofDiagnostics.length,0);checks+=3;
const filter=x=>(x.endTick??x.t??x.observedAt)<cut,fields=['decisions','rows','menus','forecasts','chainReceipts','agencyOnsets','contacts','bodySamples','hypotheses','stateHypotheses','proposals','accepted','waterFeedback','intentionEvents','frames'];const hashes={};
for(const f of fields){a.deepEqual(j[f].filter(filter),ref[f].filter(filter),f);hashes[f]=hash(j[f].filter(filter));checks++;}
const original=new Map(ref.forecasts.map(f=>[key(f.token),f])),contacts=new Map(ref.contacts.map(c=>[key(c.completion.token),c])),log=new Map(j.archiveForecasts.map(f=>[key(f.token),f])),models=new Map(),counts={forecasts:0,archiveInfluenced:0,improved:0,worsened:0,equal:0,unknown:0},scores={};
const get=t=>{const k=key([t.actor,t.session,t.epoch]);if(!models.has(k))models.set(k,createConsolidatingPredictor(t.actor,t.session,t.epoch,outcomes,attest));return models.get(k);};
const score=(id,p,y)=>{const s=scores[id]??={n:0,brier:0};s.n++;s.brier+=p.reduce((sum,v,i)=>sum+(v-(i===y?1:0))**2,0)/p.length;};
for(const x of ref.rows){
 if(x.t>=cut)break;const e=x.row,k=key(e.token),model=get(e.token);
 if(e.kind==='dispatch-return'&&original.has(k)){const f=original.get(k),p=model.predict(f.query),l=log.get(k);a(l);a.deepEqual(l.query,f.query);a.deepEqual(l.prediction,p);a.deepEqual(p.baseline,f.prediction);checks+=4;counts.forecasts++;
  const c=contacts.get(k),y=c&&c.endTick<cut?attest(c.actorId,c):null;
  if(!y){counts.unknown++;continue;}
  const i=outcomes.indexOf(y.effect),b=p.baseline.hierarchical.probabilities,z=p.consolidated.probabilities;
  score('all:recent',b,i);score('all:consolidated',z,i);
  if(p.consolidated.archiveEvidence.length){counts.archiveInfluenced++;score('influenced:recent',b,i);score('influenced:consolidated',z,i);const err=v=>v.reduce((s,x,k)=>s+(x-(k===i?1:0))**2,0),d=err(z)-err(b);counts[Math.abs(d)<=1e-12?'equal':d<0?'improved':'worsened']++;}
 }
 if(e.kind==='completion'&&contacts.has(k))model.receive(contacts.get(k));
}
for(const x of Object.values(scores))x.brier/=x.n;
a.equal(counts.forecasts,j.archiveForecasts.filter(f=>f.t<cut).length);checks++;
const report={checks,behaviorHash:hash(hashes),counts,scores,stats:Object.fromEntries(Object.entries(j.archiveStats).map(([a,v])=>[a,v.stats]))};
fs.writeFileSync('live-consolidation-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
