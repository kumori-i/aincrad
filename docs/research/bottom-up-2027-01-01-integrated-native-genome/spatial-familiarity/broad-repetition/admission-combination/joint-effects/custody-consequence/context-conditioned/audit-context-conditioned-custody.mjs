// Compare the existing appearance-conditioned own custody learner with an
// additional directly visible numeric count. This is a forecast endpoint,
// not a policy, pre-assigned value or inaccessible quantity.
import fs from 'node:fs';import a from 'node:assert/strict';import {fromStart} from './native-prediction-port.mjs';import {attestCustodyConsequence,CUSTODY_EFFECTS} from './native-own-custody-consequence.mjs';import {createOwnContextConditionedPredictor} from './own-context-conditioned-predictor.mjs';
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},key=JSON.stringify,same=(x,y)=>key(x)===key(y),brier=(p,i)=>p.reduce((s,x,j)=>s+(x-(i===j?1:0))**2,0)/p.length;
function observation(c){const q=fromStart({actorId:c.actorId,begin:c.begin,dispatch:c.dispatch,request:c.request,start:c.start});if(!q)return null;const xs=c.start.objects.filter(o=>o.id===q.target);if(xs.length!==1||!Number.isFinite(xs[0].count)||xs[0].count<=0)return null;return {...q,context:[xs[0].count]};}
function attest(actor,c){const q=observation(c),r=attestCustodyConsequence(actor,c);if(!q||!r||q.actor!==actor)return null;return {...r,context:q.context};}
const out=[];for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const models=new Map(),rows=[],counts={},inc=k=>counts[k]=(counts[k]??0)+1;
 for(const c of [...d.contacts].sort((x,y)=>x.endTick-y.endTick||x.t-y.t||x.actorId.localeCompare(y.actorId))){
  const q=observation(c);if(!q){inc('no-valid-personally-visible-count');continue;}
  const k=key([q.actor,q.session,q.epoch]),m=models.get(k)??createOwnContextConditionedPredictor(q.actor,q.session,q.epoch,CUSTODY_EFFECTS,attest);models.set(k,m);
  const pred=m.predict(q);ok(pred);const ctx=pred.hierarchyContext;
  if(ctx.conditioned){
   const prior=m.inspect(),seen=new Set();
   for(const [events,kind] of [[ctx.contextEvents,'exact'],[ctx.otherContextEvents,'other-context'],[ctx.otherCueEvents,'other-cue']]){
    for(const id of events){const r=prior.find(r=>r.event===id);ok(r&&r.actor===q.actor&&r.session===q.session&&r.epoch===q.epoch&&r.scene===q.scene&&r.motor===q.motor&&r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence&&!seen.has(r.target));seen.add(r.target);
     if(kind==='exact'){eq(r.cue,q.cue);eq(r.context,q.context);}else if(kind==='other-context'){eq(r.cue,q.cue);ok(!same(r.context,q.context));}else ok(r.cue!==q.cue);
    }
   }
  }else eq(ctx.probabilities,pred.hierarchical.probabilities);
  const actual=attest(q.actor,c),learned=m.receive(c);if(actual)eq(learned,actual);else eq(learned,null);
  if(!actual){inc('unknown-custody-endpoint');continue;}
  inc(actual.effect);inc(ctx.conditioned?'context-supported':'appearance-fallback');const i=CUSTODY_EFFECTS.indexOf(actual.effect);ok(i>=0);
  rows.push({actor:q.actor,at:q.at,event:actual.event,target:q.target,cue:q.cue,motor:q.motor,count:q.context[0],effect:actual.effect,
   baseline:pred.hierarchical,conditional:ctx,changed:!same(pred.hierarchical.probabilities,ctx.probabilities),scores:{appearance:brier(pred.hierarchical.probabilities,i),context:brier(ctx.probabilities,i)}});
 }
 const score=r=>r.length?{n:r.length,appearance:r.reduce((s,x)=>s+x.scores.appearance,0)/r.length,context:r.reduce((s,x)=>s+x.scores.context,0)/r.length}:null;
 out.push({seed:d.site.ecologySeed,arm:d.jointArm??'calibration',seconds:d.seconds,counts,scores:score(rows),supportedScores:score(rows.filter(r=>r.conditional.conditioned)),changedScores:score(rows.filter(r=>r.changed)),rows});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,context:'actual observed visible quantity only, no hidden amount',out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({rows,...r})=>r)}));
