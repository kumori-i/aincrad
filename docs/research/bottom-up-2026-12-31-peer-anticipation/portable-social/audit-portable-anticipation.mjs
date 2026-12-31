import fs from 'node:fs';import a from 'node:assert/strict';
import {anticipatePeerEffect} from './peer-anticipation.mjs';import {createGeneralSpecificPredictor} from './general-specific.mjs';
import {outcomes,attest} from '../../native-local-contact/native/native-prediction-port.mjs';
import {classifyTypedOutcome} from '../../native-local-contact/native/typed-outcome.mjs';
import {observedChange,cue} from '../../native-local-contact/native/peer-cue.mjs';import {carriedChange} from '../../native-local-contact/native/carried-presentation.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const site=Number(process.argv[2]??0),j=read(site===0?'../../native-local-contact/live-radial/unified-unified-shadow-0.json':'../../native-local-contact/holdout/unified-unified-shadow-1.json'),
prefix=site===0?j.radialPrefix:read('../../native-local-contact/prefix-general/general-port-holdout-results.json').prefix;
const groups=Object.groupBy(j.frames,f=>f.actor),frames=new Map(j.frames.map(f=>[f.actor+':'+f.t,f])),modelMap=new Map(),contacts=[...j.contacts].sort((a,b)=>a.endTick-b.endTick||a.completion.eventId-b.completion.eventId),seen=new Set(),counts={},metrics={},reports=[];let checks=0,n=0;
const get=q=>{const k=JSON.stringify([q.actor,q.session,q.epoch]);if(!modelMap.has(k))modelMap.set(k,createGeneralSpecificPredictor(q.actor,q.session,q.epoch,outcomes,attest));return modelMap.get(k);};
function visibleConsequence(f,c,p,candidates){
 const fs=groups[f.actor],before=fs.findLast(x=>x.t<c.endTick),after=fs.find(x=>x.t>=c.endTick);
 if(!before||!after||after.t-before.t!==15||!before.awake||!after.awake||before.epoch!==f.epoch||after.epoch!==f.epoch||before.scene!==f.scene||after.scene!==f.scene||before.peer?.id!==c.actorId||after.peer?.id!==c.actorId)return 'not-contiguously-visible';
 const ownTargets=j.contacts.filter(x=>x.actorId===f.actor&&x.t<=after.t&&x.endTick>before.t).map(x=>x.request.targetId);
 if(ownTargets.includes(c.request.targetId))return 'overlapping-own-contact';
 const ownGrip=g=>g.grips?.some(x=>x.visibility==='occupied'&&x.body?.id===c.request.targetId);
 if(p.effect==='custody-acquired')return !ownGrip(before)&&ownGrip(after)?'visible-peer-custody':'no-visible-grip-transition';
 if(p.effect==='material-detached'){
  const q=observedChange(before,after,ownTargets),e=classifyTypedOutcome(c.actorId,c);
  if(q.reason!=='visible-change-near-peer'||q.source!==c.request.targetId)return 'no-visible-source-transition';
  const b=carriedChange(q,before,after);
  if(e.ok&&(b.body?.id===e.evidence.successor?.id||q.newVisible?.some(x=>x.id===e.evidence.successor?.id)))return 'visible-source-and-successor';
  return 'visible-source-count-drop-only';
 }
 const x=before.objects.find(o=>o.id===c.request.targetId),y=after.objects.find(o=>o.id===c.request.targetId);
 return candidates.length===1&&x&&y&&x.count===y.count&&x.motion==='still'&&y.motion==='still'&&cue(x)===cue(y)?'unique-candidate-visible-no-change':'no-unambiguous-observed-nondetachment';
}
const score=(k,p,y)=>{const z=metrics[k]??=( {n:0,brier:0} );z.n++;z.brier+=p.reduce((s,x,i)=>s+(x-(i===y?1:0))**2,0)/p.length;};
for(const r of [...prefix].sort((a,b)=>a.t-b.t||a.actor.localeCompare(b.actor))){
 const f=frames.get(r.actor+':'+r.t);
 if(!f||f.peerLocalContact?.visibility!=='radius'||r.all?.reason!=='tentative-consistent-prefix'||!r.all.label)continue;
 const k=r.actor+'|'+r.peer+'|'+r.begin;if(seen.has(k))continue;seen.add(k);inc(counts,'first-tentative-local-episode');
 // Only prior own contacts, accepted by the same existing typed physical predictor.
 while(n<contacts.length&&contacts[n].endTick<r.t){const c=contacts[n++],t=c.begin?.token;if(!t)continue;get({actor:t.actor,session:t.session,epoch:t.epoch}).receive(c);}
 const tok=j.rows.findLast(x=>x.actorId===f.actor&&x.row.token.epoch===f.epoch&&x.t<f.t)?.row.token;if(!tok){inc(counts,'no-own-scope');continue;}
 const scope={actor:f.actor,session:tok.session,epoch:f.epoch,scene:f.scene},model=get(scope),prior=model.inspect(),sequence=1+Math.max(0,...prior.map(x=>x.sequence));
 const prediction=anticipatePeerEffect(f,r,scope,sequence,model,outcomes),blank=anticipatePeerEffect(f,r,scope,sequence,createGeneralSpecificPredictor(scope.actor,scope.session,scope.epoch,outcomes,attest),outcomes);
 a.equal(blank.tentative??null,null);a.equal(anticipatePeerEffect(f,{...r,all:{label:null}},scope,sequence,model,outcomes).reason,'scope-or-no-current-motion');a.deepEqual(model.inspect(),prior);checks+=3;
 inc(counts,prediction.reason);
 const cs=j.contacts.filter(c=>c.actorId===r.peer&&c.t<r.t&&c.endTick>r.t&&c.dispatch.admitted&&!c.dispatch.threw&&c.completion.result.durationSeconds>0);
 let validation=null;
 if(cs.length!==1)inc(counts,'no-exact-peer-receipt');
 else{
  const c=cs[0],truth=attest(c.actorId,c),coverage=prediction.candidates?.some(o=>o.target===c.request.targetId)??false;inc(counts,coverage?'target-covered':'target-not-covered');
  if(!truth){inc(counts,'peer-outcome-uncertified');validation={actualMotor:c.request.type,target:c.request.targetId,event:c.completion.eventId,coverage,actualOutcome:null};}
  else {
   const visibility=visibleConsequence(f,c,truth,prediction.candidates??[]);inc(counts,'visible:'+visibility);
   validation={actualMotor:c.request.type,target:c.request.targetId,event:c.completion.eventId,coverage,actualOutcome:truth.effect,visibility,completed:c.endTick};
   if(coverage&&prediction.hierarchical){const y=outcomes.indexOf(truth.effect);a(y>=0);checks++;for(const mode of ['uniform','general','hierarchical'])score(mode,prediction[mode],y);
    inc(counts,prediction.tentative===null?'effect-abstained':prediction.tentative===truth.effect?'effect-correct':'effect-wrong');
   }else if(prediction.tentative)inc(counts,'tentative-without-actual-target-coverage');
  }
 }
 reports.push({actor:r.actor,peer:r.peer,t:r.t,begin:r.begin,prediction,validation});
}
for(const x of Object.values(metrics))x.brier/=x.n;
const out={site,checks,counts,metrics,reports};fs.writeFileSync('peer-anticipation-'+site+'-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,reports:reports.map(r=>({actor:r.actor,peer:r.peer,t:r.t,prediction:{reason:r.prediction.reason,motor:r.prediction.motor,targets:r.prediction.candidates?.map(c=>c.target),tentative:r.prediction.tentative},validation:r.validation}))},null,2));
