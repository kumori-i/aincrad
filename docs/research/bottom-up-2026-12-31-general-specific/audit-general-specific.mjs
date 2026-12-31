import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createGeneralSpecificPredictor} from './general-specific.mjs';
import {outcomes,fromStart,attest} from './native-prediction-port.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const original=['cueMotor','motor','cue','uniform'],modes=[...original,'fallback','hierarchical'],motors=new Set(['pull','strike','grasp']);
const panel=read('panel.json').map((site,i)=>({dir:'native-prediction-fresh',i,site,cohort:'fresh'}));
assert(panel.length<=6&&panel.length>0);
const all=[],sites=[];let checks=0,fixture=null;
const inc=(o,k)=>o[k]=(o[k]??0)+1;
function metrics(rows){
 const out={n:rows.length};
 for(const m of modes){
  let loss=0,brier=0,correct=0,confidence=0,ties=0,support=0;const bins=Array.from({length:5},()=>({count:0,correct:0,confidence:0}));
  for(const r of rows){
   const p=r.pred[m].probabilities,y=outcomes.indexOf(r.effect),mx=Math.max(...p),hit=p.indexOf(mx)===y;
   loss-=Math.log(p[y]);brier+=p.reduce((s,v,i)=>s+(v-(i===y?1:0))**2,0);correct+=Number(hit);confidence+=mx;ties+=Number(p.filter(v=>v===mx).length>1);support+=Number(r.pred[m].count>0);
   const b=bins[Math.min(4,Math.floor(mx*5))];b.count++;b.correct+=Number(hit);b.confidence+=mx;
  }
  const n=rows.length;out[m]={logLoss:n?loss/n:null,brier:n?brier/n:null,accuracy:n?correct/n:null,confidence:n?confidence/n:null,ties,support,bins:bins.map(b=>({count:b.count,accuracy:b.count?b.correct/b.count:null,confidence:b.count?b.confidence/b.count:null}))};
 }
 return out;
}
for(const {dir,i,cohort,site} of panel){
 const j=read('shadow-'+i+'.json');assert.deepEqual(j.site,site);
 const stats={},models=new Map(),pending=new Map(),histories=new Map(),rows=[],timeline=[];
 for(const [index,c] of j.contacts.entries()){
  inc(stats,'contacts');
  if(!motors.has(c.request?.type)){inc(stats,'excludedInspection');continue;}
  inc(stats,'completedMotor');assert(c.t<c.endTick);timeline.push({tick:c.t,type:'start',index});timeline.push({tick:c.endTick,type:'end',index});
 }
 timeline.sort((a,b)=>a.tick-b.tick||(a.type===b.type?a.index-b.index:a.type==='start'?-1:1));
 for(const x of timeline){
  const c=j.contacts[x.index];
  if(x.type==='start'){
   const q=fromStart({actorId:c.actorId,begin:c.begin,dispatch:c.dispatch,request:c.request,start:c.start});
   if(!q){inc(stats,'noUsableStart');continue;}
   const key=JSON.stringify([q.actor,q.session,q.epoch]);
   if(!models.has(key)){models.set(key,createGeneralSpecificPredictor(q.actor,q.session,q.epoch,outcomes,attest));histories.set(key,[]);}
   const pred=models.get(key).predict(q);assert(pred);inc(stats,'predictions');
   const hist=histories.get(key).slice(-64).filter(a=>a.tick<x.tick&&a.r.at<q.at&&a.r.sequence<q.sequence&&a.r.scene===q.scene&&a.r.target!==q.target);
   for(const m of original){
    const prior=hist.filter(({r})=>m!=='uniform'&&(!['motor','cueMotor'].includes(m)||r.motor===q.motor)&&(!['cue','cueMotor'].includes(m)||r.cue===q.cue));
    const distinct=prior.filter(({r},i)=>!prior.slice(i+1).some(z=>z.r.target===r.target));
    assert.equal(pred[m].count,distinct.length);assert.deepEqual(new Set(pred[m].events),new Set(distinct.map(z=>z.r.event)));
    const p=outcomes.map(k=>(1+distinct.filter(z=>z.r.effect===k).length)/(3+distinct.length));
    assert.deepEqual(pred[m].probabilities,p);assert(Math.abs(p.reduce((s,v)=>s+v,0)-1)<1e-10);checks++;
   }
   const choose=pred.cueMotor.count?pred.cueMotor:pred.motor;
   assert.deepEqual(pred.fallback,choose);checks++;
   const context=hist.filter(({r})=>r.motor===q.motor&&r.cue===q.cue);
   const distinct=a=>a.filter(({r},i)=>!a.slice(i+1).some(z=>z.r.target===r.target));
   const specific=distinct(context);
   const other=distinct(hist.filter(({r})=>r.motor===q.motor&&r.cue!==q.cue&&!specific.some(z=>z.r.target===r.target)));
   const h=pred.hierarchical;
   assert.equal(h.specificCount,specific.length);
   if(!specific.length){
    assert.deepEqual(h.probabilities,pred.motor.probabilities);assert.equal(h.otherCount,pred.motor.count);assert.deepEqual(h.otherEvents,pred.motor.events);
   }else{
    assert.equal(h.otherCount,other.length);assert.equal(h.count,specific.length+other.length);
    assert.deepEqual(new Set(h.specificEvents),new Set(specific.map(z=>z.r.event)));
    assert.deepEqual(new Set(h.otherEvents),new Set(other.map(z=>z.r.event)));
    const p=outcomes.map(k=>(specific.filter(z=>z.r.effect===k).length+3*((1+other.filter(z=>z.r.effect===k).length)/(other.length+3)))/(specific.length+3));
    assert.deepEqual(h.probabilities,p);
   }
   assert(Math.abs(h.probabilities.reduce((s,v)=>s+v,0)-1)<1e-10);checks++;
   pending.set(x.index,{q,pred,key});
  }else{
   const p=pending.get(x.index),physical=classifyTypedOutcome(c.actorId,c);
   if(!physical.ok||!outcomes.includes(physical.effect)){inc(stats,'unknownMotor');if(p)assert.equal(models.get(p.key).receive(c),null);continue;}
   inc(stats,'verified:'+physical.effect);
   assert(p,'certified contact lacked start view');
   const rec=models.get(p.key).receive(c);assert(rec,'valid receipt not retained');assert.equal(rec.effect,physical.effect);
   histories.get(p.key).push({tick:x.tick,r:rec});assert(models.get(p.key).inspect().length<=64);
   const row={cohort,dir,i,t:c.t,endTick:c.endTick,actor:p.q.actor,scene:p.q.scene,motor:p.q.motor,cue:p.q.cue,target:p.q.target,event:rec.event,effect:rec.effect,pred:p.pred};
   rows.push(row);all.push(row);if(!fixture)fixture={c,query:p.q};
  }
 }
 const considered=rows.filter(r=>r.pred.cueMotor.count>0);
 sites.push({dir,i,cohort,inputHash:hash(j.contacts),stats,metrics:metrics(rows),supported:metrics(considered),actors:Object.fromEntries(['aster','mira'].map(a=>[a,metrics(rows.filter(r=>r.actor===a))]))});
}
const groups={};
for(const cohort of ['fresh']){
 const r=all.filter(r=>r.cohort===cohort);
 groups[cohort]={metrics:metrics(r),supported:metrics(r.filter(x=>x.pred.cueMotor.count>0)),actors:Object.fromEntries(['aster','mira'].map(a=>[a,metrics(r.filter(x=>x.actor===a))])),effectCounts:Object.fromEntries(outcomes.map(k=>[k,r.filter(x=>x.effect===k).length]))};
}
fs.writeFileSync('prediction-results.json',JSON.stringify({checks,groups,sites,rows:all},null,2)+'\n');
fs.writeFileSync('fixture.json',JSON.stringify(fixture,null,2)+'\n');
const compact={checks,groups,sites:sites.map(s=>({dir:s.dir,i:s.i,cohort:s.cohort,inputHash:s.inputHash,stats:s.stats,n:s.metrics.n,context:s.metrics.cueMotor.logLoss,motor:s.metrics.motor.logLoss,fallback:s.metrics.fallback.logLoss,hierarchical:s.metrics.hierarchical.logLoss,support:s.supported.n})),predictionHash:hash(all)};
fs.writeFileSync('prediction-compact.json',JSON.stringify(compact,null,2)+'\n');
for(const [k,g] of Object.entries(groups))console.log(k,g.metrics.n,g.effectCounts,JSON.stringify(Object.fromEntries(modes.map(m=>[m,{loss:g.metrics[m].logLoss,brier:g.metrics[m].brier,support:g.metrics[m].support,accuracy:g.metrics[m].accuracy}]))), 'supported n=',g.supported.n,'loss=',g.supported.cueMotor.logLoss,g.supported.motor.logLoss);
console.log(checks,'independent probability checks',compact.predictionHash);
