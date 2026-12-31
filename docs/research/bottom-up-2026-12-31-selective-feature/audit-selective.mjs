import a from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {createSelectiveFeaturePredictor} from './selective-feature.mjs';
import {createGeneralSpecificPredictor} from './general-specific.mjs';
import {appearanceKeys,appearanceFeatures} from './appearance-port.mjs';
import {outcomes,attest,fromStart} from './native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const panel=read('panel.json').map((site,i)=>({dir:'native-selective-feature',i,site,file:'mixed-shadow-'+i+'.json',group:'fresh-mixed'}));
const names=['hierarchical','motor','cueMotor','uniform','featureFixed','featureAdaptive','featureSelective'],all=[],sites=[];
const probs=(r,m)=>r.pred[m].probabilities??r.pred[m],inc=(o,k)=>o[k]=(o[k]??0)+1,distinct=rs=>[...new Map(rs.map(r=>[r.target,r])).values()];
let checks=0;
function metrics(rows){const result={n:rows.length};for(const k of names){let loss=0,brier=0;for(const r of rows){const p=probs(r,k),y=outcomes.indexOf(r.effect);loss-=Math.log(p[y]);brier+=p.reduce((s,x,i)=>s+(x-(i===y?1:0))**2,0);}result[k]={loss:rows.length?loss/rows.length:null,brier:rows.length?brier/rows.length:null};}return result;}
function sets(rows){return {all:metrics(rows),partial:metrics(rows.filter(r=>r.pred.featureExperts.length)),unseen:metrics(rows.filter(r=>!r.pred.cueMotor.count)),unseenPartial:metrics(rows.filter(r=>!r.pred.cueMotor.count&&r.pred.featureExperts.length)),learnedReliability:metrics(rows.filter(r=>r.pred.featureExperts.some(e=>e.reliabilityEvents.length))),activated:metrics(rows.filter(r=>r.pred.selectiveExperts.some(e=>e.supported))),activatedUnseen:metrics(rows.filter(r=>!r.pred.cueMotor.count&&r.pred.selectiveExperts.some(e=>e.supported)))};}
for(const {dir,i,file,group,site} of panel){
 const j=read(file);a.deepEqual(j.site,site);
 const stats={},models=new Map(),baseline=new Map(),hist=new Map(),cal=new Map(),pending=new Map(),rows=[],timeline=[];
 for(const [index,c] of j.contacts.entries()){inc(stats,'contacts');if(!['pull','grasp','strike'].includes(c.request.type)){inc(stats,'inspection');continue;}timeline.push({t:c.t,start:true,index},{t:c.endTick,start:false,index});}
 timeline.sort((a,b)=>a.t-b.t||Number(b.start)-Number(a.start)||a.index-b.index);
 for(const x of timeline){
  const c=j.contacts[x.index];
  if(x.start){
   const q=fromStart(c);if(!q){inc(stats,'no-start');continue;}const k=JSON.stringify([q.actor,q.session,q.epoch]);
   if(!models.has(k)){models.set(k,createSelectiveFeaturePredictor(q.actor,q.session,q.epoch,outcomes,attest,appearanceKeys,appearanceFeatures));baseline.set(k,createGeneralSpecificPredictor(q.actor,q.session,q.epoch,outcomes,attest));hist.set(k,[]);cal.set(k,[]);}
   const model=models.get(k),pred=model.predict(q);a(pred);inc(stats,'forecasts');
   const {featureExperts,featureFixed,featureAdaptive,selectiveExperts,featureSelective,...b}=pred;a.deepEqual(b,baseline.get(k).predict(q));checks++;
   const f=appearanceFeatures(q.cue),prior=hist.get(k).slice(-64).filter(r=>r.target!==q.target&&r.scene===q.scene&&r.motor===q.motor&&r.at<q.at&&r.sequence<q.sequence);
   const calibration=cal.get(k).slice(-64).filter(r=>r.target!==q.target&&r.scene===q.scene&&r.motor===q.motor&&r.at<q.at&&r.sequence<q.sequence);
   const exp=[];
   for(const key of appearanceKeys){
    const matching=distinct(prior.filter(r=>appearanceFeatures(r.cue)[key]===f[key]));
    if(!matching.some(r=>r.cue!==q.cue))continue;
    const other=distinct(prior.filter(r=>appearanceFeatures(r.cue)[key]!==f[key]&&!matching.some(m=>m.target===r.target)));
    const p=outcomes.map(l=>(matching.filter(r=>r.effect===l).length+3*(1+other.filter(r=>r.effect===l).length)/(3+other.length))/(3+matching.length));
    const h=distinct(calibration.filter(r=>Object.hasOwn(r.relative,key))),ratio=h.reduce((s,r)=>s+r.relative[key],0);
    const e=featureExperts.find(e=>e.key===key);a(e);a.deepEqual(e.events,matching.map(r=>r.event));a.deepEqual(e.otherEvents,other.map(r=>r.event));a.deepEqual(e.reliabilityEvents,h.map(r=>r.event));a.equal(e.partial,matching.filter(r=>r.cue!==q.cue).length);
    a(e.probabilities.every((v,i)=>Math.abs(v-p[i])<1e-12));a(Math.abs(e.logRatio-ratio)<1e-12);a(Math.abs(e.weight-Math.exp(Math.max(-4,Math.min(4,ratio)))/3)<1e-12);
    const eligible=distinct(calibration.filter(r=>Object.hasOwn(r.relative,key)&&hist.get(k).slice(-64).some(z=>z.event===r.event&&z.sequence===r.sequence&&z.target===r.target&&z.motor===r.motor&&z.scene===r.scene&&appearanceFeatures(z.cue)[key]===f[key])));
    const score=eligible.reduce((s,r)=>s+r.relative[key],0),supported=eligible.length>=2&&score>0,weight=supported?Math.min(1,Math.exp(Math.min(score,4))/3):0;
    const sel=selectiveExperts.find(x=>x.key===key);a(sel);a.equal(sel.value,f[key]);a.deepEqual(sel.calibrationEvents,eligible.map(r=>r.event));a.deepEqual(sel.calibrationTargets,eligible.map(r=>r.target));a(Math.abs(sel.logRatio-score)<1e-12);a.equal(sel.supported,supported);a(Math.abs(sel.weight-weight)<1e-12);
    exp.push({p,w:e.weight,selective:weight});checks+=13;
   }
   a.equal(featureExperts.length,exp.length);a.equal(selectiveExperts.length,exp.length);
   if(selectiveExperts.some(e=>e.supported))inc(stats,'activatedForecast');else {inc(stats,'abstainedForecast');a.deepEqual(featureSelective,pred.hierarchical.probabilities);}
   for(const [k,p] of [['featureFixed',featureFixed],['featureAdaptive',featureAdaptive],['featureSelective',featureSelective]]){const weights=exp.map(e=>k==='featureFixed'?1/3:k==='featureSelective'?e.selective:e.w),total=1+weights.reduce((s,w)=>s+w,0);const expected=pred.hierarchical.probabilities.map((v,i)=>(v+exp.reduce((s,e,k)=>s+e.p[i]*weights[k],0))/total);a(p.every((v,i)=>Math.abs(v-expected[i])<1e-12));a(Math.abs(p.reduce((s,v)=>s+v,0)-1)<1e-9);checks+=2;}
   pending.set(x.index,{q,pred,k});
  }else{
   const p=pending.get(x.index),r=attest(c.actorId,c);
   if(!r){inc(stats,'unknown');if(p){a.equal(models.get(p.k).receive(c),null);a.equal(baseline.get(p.k).receive(c),null);}continue;}
   a(p);const model=models.get(p.k),rec=model.receive(c);a.deepEqual(rec,r);a.deepEqual(baseline.get(p.k).receive(c),r);
   const y=outcomes.indexOf(r.effect),relative=Object.fromEntries(p.pred.featureExperts.map(e=>[e.key,Math.log(e.probabilities[y]/p.pred.hierarchical.probabilities[y])]));
   const expected={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene,target:r.target,motor:r.motor,sequence:r.sequence,event:r.event,at:r.at,relative};
   const actual=model.inspectCalibration().at(-1);a.deepEqual(actual,expected);cal.get(p.k).push(expected);hist.get(p.k).push(r);a(model.inspectCalibration().length<=64&&model.inspect().length<=64);checks+=3;
   const row={group,dir,i,file,t:c.t,actor:r.actor,motor:r.motor,cue:r.cue,target:r.target,effect:r.effect,pred:p.pred};rows.push(row);all.push(row);inc(stats,'certified:'+r.effect);
  }
 }
 sites.push({dir,i,file,group,inputHash:hash(j.contacts),stats,sets:sets(rows)});
}
const groups=Object.fromEntries([...new Set(all.map(r=>r.group))].map(g=>[g,sets(all.filter(r=>r.group===g))]));
const compact={checks,streams:sites.length,groups,sites:sites.map(s=>({...s,sets:{all:s.sets.all,partial:s.sets.partial,unseenPartial:s.sets.unseenPartial}})),predictionHash:hash(all)};
fs.writeFileSync('selective-results.json',JSON.stringify({compact,rows:all},null,2)+'\n');fs.writeFileSync('selective-compact.json',JSON.stringify(compact,null,2)+'\n');
console.log(JSON.stringify({checks,streams:sites.length,groups},null,2));
