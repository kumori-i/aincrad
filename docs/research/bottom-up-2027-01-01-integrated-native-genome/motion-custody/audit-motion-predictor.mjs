import fs from 'node:fs';import a from 'node:assert/strict';
import {createGeneralSpecificPredictor} from './fresh/general-specific.mjs';import {attest,fromStart,outcomes} from './fresh/native-prediction-port.mjs';import {attestMotionCustody} from './fresh/native-motion-custody.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),key=x=>JSON.stringify(x),inc=(o,k)=>o[k]=(o[k]??0)+1,brier=(p,y)=>p.reduce((s,x,i)=>s+(x-(i===y?1:0))**2,0)/p.length;
const out={checks:0,arms:[]};
for(const mode of ['history-active','history-withheld']){
 const j=read('fresh/fresh-'+mode+'-3.json'),contacts=new Map(j.contacts.map(c=>[key(c.completion.token),c])),newProof=new Map(),counts={},scores=[],states=new Map(),changedEvents=new Map();
 for(const w of j.motionReceipts){
  const c=contacts.get(key(w.token));a(c);const z=attestMotionCustody(w.actor,c,w.samples);a.deepEqual(z,w.proof);out.checks+=2;
  if(!z.ok||attest(w.actor,c))continue;
  const q=fromStart(c);a(q);a.equal(z.token.actor,q.actor);a.equal(z.token.sequence,q.sequence);a.equal(z.eventId,c.completion.eventId);out.checks+=4;
  newProof.set(key(w.token),{...q,event:z.eventId,startedAt:q.at,at:z.clock.endedAt,paid:z.clock.paidSeconds,effect:'custody-acquired'});inc(counts,'new-motion-receipts');
 }
 const rows=new Map(j.rows.filter(x=>x.row.kind==='dispatch-return').map(x=>[key(x.row.token),x.row])),events=[];
 for(const f of j.forecasts){const r=rows.get(key(f.token));a(r);events.push({kind:'forecast',order:r.recordSequence,token:f.token,f});}
 for(const c of j.contacts)events.push({kind:'receipt',order:c.completion.recordSequence,token:c.completion.token,c});
 const scope=t=>key([t.actor,t.session,t.epoch]);
 for(const e of events.sort((a,b)=>a.token.actor.localeCompare(b.token.actor)||a.token.session.localeCompare(b.token.session)||a.token.epoch-b.token.epoch||a.order-b.order)){
  const t=e.token,k=scope(t);if(!states.has(k)){
   const baseline=createGeneralSpecificPredictor(t.actor,t.session,t.epoch,outcomes,attest);
   const enhanced=createGeneralSpecificPredictor(t.actor,t.session,t.epoch,outcomes,(actor,c)=>attest(actor,c)??newProof.get(key(c.completion.token))??null);
   states.set(k,{baseline,enhanced});changedEvents.set(k,new Set());
  }
  const {baseline,enhanced}=states.get(k);
  if(e.kind==='receipt'){
   const b=baseline.receive(e.c),p=enhanced.receive(e.c);
   if(!b&&p){a(newProof.has(key(t)));changedEvents.get(k).add(p.event);inc(counts,'new-accepted');out.checks++;}
   continue;
  }
  const f=e.f,b=baseline.predict(f.query),p=enhanced.predict(f.query);a.deepEqual(b,f.prediction);out.checks++;inc(counts,'forecasts');
  const evidence=[...p.hierarchical.specificEvents,...p.hierarchical.otherEvents].filter(x=>changedEvents.get(k).has(x));
  if(!evidence.length)continue;inc(counts,'with-new-motion-evidence');const c=contacts.get(key(t)),truth=c&&attest(t.actor,c);
  if(!truth){inc(counts,'no-strict-future-outcome');continue;}
  const y=outcomes.indexOf(truth.effect);a(y>=0);out.checks++;
  const before=brier(b.hierarchical.probabilities,y),after=brier(p.hierarchical.probabilities,y);
  scores.push({t:f.t,actor:t.actor,query:f.query,evidence,truth:truth.effect,before,after});
  inc(counts,after<before?'improved':after>before?'worse':'equal');
 }
 const averages=scores.length?{baseline:scores.reduce((s,x)=>s+x.before,0)/scores.length,enhanced:scores.reduce((s,x)=>s+x.after,0)/scores.length}:null;
 for(const {baseline,enhanced} of states.values()){baseline.close();enhanced.close();}
 out.arms.push({mode,counts,averages,scores});
}
fs.writeFileSync('motion-prediction-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,arms:out.arms.map(x=>({...x,scores:x.scores.length}))},null,2));
