import fs from 'node:fs';import a from 'node:assert/strict';
import {createSelectiveFeaturePredictor} from './selective-feature.mjs';
import {attestAccess} from '../access-forecast/access-code-blind.mjs';
import {cue,distance} from '../access-forecast/peer-cue.mjs';
import {fromStart,attest} from '../native/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const path=process.argv[2]??'../native/unified-unified-shadow-0.json',j=read(path),groups=Object.groupBy(j.frames,x=>x.actor),models=new Map(),queries=[],outcomes=[],counts={},examples=[],screen=[];let checks=0;
const cues=new Map(read(process.argv[4]??'general-port-results.json').prefix.map(x=>[x.actor+':'+x.t,x]));
const labels=['access-confirmed','contended-confirmed'],keys=['relation','activity','pattern'];
const features=c=>{try{const [relation,activity,pattern]=JSON.parse(c);return {relation,activity,pattern}}catch{return null}};
const toCue=c=>JSON.stringify(c.split('|').length===3?c.split('|'):[...c.split('|'),'unrecognized']);
const q2=q=>({actor:q.actor,session:q.session,epoch:q.epoch,scene:q.scene,target:q.target,sequence:q.sequence,at:q.at,cue:toCue(q.context),motor:'contact-access'});
const scopeKey=q=>JSON.stringify([q.actor,q.session,q.epoch]),get=q=>{const k=scopeKey(q);if(!models.has(k)){let permit=null;const model=createSelectiveFeaturePredictor(q.actor,q.session,q.epoch,labels,(actor,r)=>r===permit&&r.record.actor===actor?r.record:null,keys,features);models.set(k,{model,receive(r){
 const record={...q2(r),event:r.event,startedAt:r.startedAt,at:r.at,paid:r.paid,effect:r.effect};
 const domain={completion:{token:{actor:r.actor,session:r.session,epoch:r.epoch,sequence:r.sequence},eventId:r.event},request:{type:'contact-access',targetId:r.target},record};
 permit=domain;let out;try{out=model.receive(domain)}finally{permit=null;}return out;
 }});}return models.get(k)};
function observedContext(q,view,frame){
 if(!frame||frame.actor!==q.actor||frame.epoch!==q.epoch||frame.scene!==q.scene||!frame.awake||frame.t>=q.t||q.t-frame.t>15||frame.at>=q.at)return null;
 const o=view.objects.filter(o=>o.id===q.target&&o.scene===q.scene&&o.motion==='still'&&o.count>0&&cue(o));if(o.length!==1)return null;
 if(!frame.peer)return 'peer-unobserved|activity-unknown';
 const z=frame.objects.filter(x=>x.id===q.target&&x.scene===q.scene&&x.motion==='still'&&x.count>0&&cue(x)===cue(o[0])&&same(x.position,o[0].position));if(z.length!==1)return null;
 const d=distance(z[0].position,frame.peer.position),rel=d<=1e-6?'coincident':d<=80?'within-reach':'beyond-reach';
 const state=frame.peerMotor?.visibility==='pose'||frame.peerLocalContact?.visibility==='radius'?'active':frame.peerMotor?.visibility==='still'?'still':'unknown';
 const h=cues.get(q.actor+':'+frame.t);const label=h?.peer===frame.peer.id&&h.all.label&&h.all.reason==='tentative-consistent-prefix'?h.all.label:'unrecognized';return rel+'|'+state+'|'+label;
}
for(const c of j.contacts){
 const base=fromStart(c);if(!base){inc(counts,'no-admission-query');continue;}
 const q={...base,t:c.t},f=groups[c.actorId].findLast(x=>x.t<c.t),context=observedContext(q,c.start,f);
 if(!context){inc(counts,'no-current-sensory-context');continue;}
 q.context=context;
 const post=groups[c.actorId].find(x=>x.t>=c.endTick&&x.t-c.endTick<=15);
 const masked=structuredClone(c);delete masked.completion.result.code;delete masked.dispatch.result.code;
 const blocked=attestAccess(masked,post),physical=attest(c.actorId,c);a(!(blocked&&physical));checks++;
 let effect=null,record=null;
 if(blocked){effect='contended-confirmed';record={...q,startedAt:q.at,event:blocked.event,t:blocked.observedAt,at:blocked.at,effect,paid:blocked.paid};}
 else if(physical){effect='access-confirmed';record={...q,startedAt:q.at,event:physical.event,t:c.endTick,at:physical.at,effect,paid:physical.paid};}
 queries.push({q,kind:'contact',effect,event:c.completion.eventId});
 if(record){a(record.t>q.t&&record.at>q.at);checks++;outcomes.push(record);}
 else inc(counts,'unknown-outcome');
}
// Prespecified query on the actual original optional menu; not an active rule.
if(j.site.seed===75800){
 const m=j.menus.find(m=>m.t===6259&&m.view.actor==='aster'),f=groups.aster.findLast(x=>x.t<m.t),tok=j.rows.filter(x=>x.actorId==='aster'&&x.t<=m.t).at(-1).row.token;
 for(let i=0;i<m.trace.choices.length;i++){
  const x=m.trace.choices[i],q={actor:m.view.actor,session:tok.session,epoch:m.view.epoch,scene:m.view.scene,target:x.action.targetId,sequence:tok.sequence,t:m.t,at:m.at};
  if(!['grasp','pull','strike'].includes(x.action.type)||typeof q.target!=='string')continue;
  const context=observedContext(q,m.view,f);if(context)queries.push({q:{...q,context},kind:'screen',choice:x,index:i});
 }
}
queries.sort((a,b)=>a.q.t-b.q.t);outcomes.sort((a,b)=>a.t-b.t||a.event-b.event);let n=0;
const sums={},score=(k,p,y)=>{const z=sums[k]??=( {n:0,brier:0,meanPrediction:0} );z.n++;z.brier+=(p-y)**2;z.meanPrediction+=p;};
for(const x of queries){
 const q=x.q;while(n<outcomes.length&&outcomes[n].t<q.t){const r=outcomes[n++];if(!get(r).receive(r))inc(counts,'authority-or-time-rejected');checks++;}
 const {model}=get(q),before=model.inspect(),full=model.predict(q2(q));a(full);a.deepEqual(model.inspect(),before);checks+=2;
 const p={uniform:.5,general:full.motor.probabilities[1],hierarchical:full.hierarchical.probabilities[1],featureFixed:full.featureFixed[1],featureAdaptive:full.featureAdaptive[1],featureSelective:full.featureSelective[1],specificCount:full.hierarchical.specificCount,experts:full.selectiveExperts.map(e=>({key:e.key,value:e.value,count:e.calibrationTargets.length,supported:e.supported,events:e.calibrationEvents,weight:e.weight,probability:e.probabilities[1]}))};
 if(x.kind==='screen'){screen.push({index:x.index,choice:x.choice,context:q.context,prediction:p});continue;}
 inc(counts,'query:'+q.context);
 if(x.effect){inc(counts,'actual:'+x.effect);inc(counts,'actual:'+q.context+':'+x.effect);const y=+(x.effect==='contended-confirmed');
  for(const mode of ['uniform','general','hierarchical','featureFixed','featureAdaptive','featureSelective']){score(mode,p[mode],y);score(mode+':'+x.effect,p[mode],y);}
  if(p.specificCount)inc(counts,'prior-specific-available');
 }
 examples.push({actor:q.actor,t:q.t,target:q.target,context:q.context,effect:x.effect,event:x.event,prediction:p});
}
for(const z of Object.values(sums)){z.brier/=z.n;z.meanPrediction/=z.n;}
const out={checks,counts,metrics:sums,screen,examples};fs.writeFileSync(process.argv[3]??'access-feature-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,counts,metrics:sums,screen},null,2));
