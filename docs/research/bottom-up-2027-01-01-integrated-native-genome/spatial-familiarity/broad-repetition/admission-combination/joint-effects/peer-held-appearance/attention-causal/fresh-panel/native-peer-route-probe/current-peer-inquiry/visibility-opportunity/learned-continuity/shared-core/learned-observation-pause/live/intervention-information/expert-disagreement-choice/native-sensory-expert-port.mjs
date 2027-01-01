// Same-life live sensory forecast appraisal. The existing native observer
// port attests actual personally observed completed windows. No rank.
import {deriveOwnVisibleContactPhase as derive,CONTACT_PHASE_RULES as P} from './visible-contact-phase.mjs';
import {createOwnObservedWindowPredictor as make} from './own-observed-window-predictor.mjs';
import {createOwnSensoryExpertJudgment as judge} from './own-sensory-expert-judgment.mjs';
import a from 'node:assert/strict';
const names=['base','phase','joint'],h=300,cadence=15,R=400,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),K=['actor','epoch','scene'],match=(s,x)=>x&&K.every(k=>s[k]===x[k]);
const baseContext=f=>({coarse:f.peerLocalContact?.visibility==='radius'||f.peerMotor?.visibility==='pose'?'visible-contact-pose':f.peerMotor?.visibility==='still'?'no-visible-contact-pose':'unknown-pose',fine:dist(f.position,f.peer.position)/R<.5?'inner':dist(f.position,f.peer.position)/R<.8?'middle':'edge'});
export function createNativeSensoryExpertPort(scope){
 const s=Object.freeze({...scope}),frames=[],pending=new Map(),queries=[],calibration=[];let permit=null,jpermit=null,closed=false;
 const models=names.map(()=>make(s,h,(_,x)=>x===permit?x:null)),judgment=judge(s,h,names,(_,x)=>x===jpermit?x:null);
 function descriptor(t,source,oldContext){
  const samples=frames.filter(x=>x.t<t).slice(-P.historyLimit).map(x=>({...s,t:x.t,source:x.peer?.id??null,awake:x.awake,contact:x.peerLocalContact?.visibility==='radius'||x.peerMotor?.visibility==='pose'?'contact':x.peerMotor?.visibility==='still'?'no-contact':'unknown',authority:false,provenance:'own-visible-contact-sample'}));
  const z=derive(s,{...s,t,source,cadence,horizon:h},samples,(_,x)=>x),phase=z.reason==='own-visible-contact-phase'?z.context:'phase-unavailable';
  return [oldContext,{coarse:phase,fine:oldContext.fine},{coarse:oldContext.coarse,fine:JSON.stringify([oldContext.fine,phase])}];
 }
 const predict=(t,source,cs)=>models.map((m,i)=>m.predict({...s,t,source,observed:true,context:cs[i]}));
 function set(ps,cs){if(ps.some(x=>x.reason!=='own-observed-window-estimate'))return null;const v=[ps[0].coarse,ps[1].coarse,ps[2].specific],c=[cs[0].coarse,cs[1].coarse,JSON.stringify([cs[2].coarse,cs[2].fine])];return v.map((x,i)=>({name:names[i],context:c[i],p:x.p,count:x.count}));}
 const supports=x=>x&&x.every(z=>z.count>0);
 function frameBefore(f){
  if(closed||!match(s,f))return;frames.push(structuredClone(f));if(frames.length>P.historyLimit)frames.shift();
  for(const t of pending.keys())if(t+h<f.t)pending.delete(t);
  if(f.awake&&f.peer?.id&&(f.t-15)%h===0){const cs=descriptor(f.t+1,f.peer.id,baseContext(f)),ps=predict(f.t,f.peer.id,cs);pending.set(f.t,{cs,xs:set(ps,cs)});}
 }
 function completed(r){
  if(closed||!match(s,r))return;const p=pending.get(r.startTick);a.ok(p,'training start exists in same private frame scope');pending.delete(r.startTick);a.deepEqual(p.cs[0],r.context);
  for(let i=0;i<models.length;i++){const z={...r,context:p.cs[i]};permit=z;const v=models[i].receive(z);permit=null;a.equal(v.reason,'retained-own-observed-window');}
  if(supports(p.xs)){const row={...s,source:r.source,startTick:r.startTick,recognizedTick:r.recognizedTick,forecasts:p.xs,eventOccurred:r.eventOccurred,complete:true,observedAtStart:true,provenance:'own-completed-sensory-expert-calibration',authority:false};jpermit=row;const z=judgment.receive(row);jpermit=null;a.equal(z.reason,'retained-own-expert-calibration');calibration.push(row);}
 }
 function query(q,info){
  if(closed||!same(q.scope,s)||!info)return;const cs=descriptor(q.t,q.peer.id,info.context),ps=predict(q.t,q.peer.id,cs);a.deepEqual(ps[0],info.prediction);
  const xs=set(ps,cs);if(!xs)return;
  let selection={reason:'unsupported-current-feature-context',authority:false,selected:'base',p:xs[0].p,count:xs[0].count,candidates:[]};
  if(supports(xs)){const z={...s,t:q.t,source:q.peer.id,observed:true,authority:false,forecasts:xs};jpermit=z;selection=judgment.choose(z);jpermit=null;a.ok(selection.selected);}
  queries.push({t:q.t,forecast:{base:xs[0].p,phase:xs[1].p,joint:xs[2].p,selected:selection.p,noWitness:0},selection,counts:xs.map(x=>x.count),calibrationRetained:judgment.inspect().length});return {selection,base:ps[0],forecasts:xs};
 }
 return Object.freeze({frameBefore,completed,query,finish:()=>structuredClone({scope:s,calibration,queries,retained:judgment.inspect().length}),close(){closed=true;pending.clear();frames.length=0;models.forEach(x=>x.close());judgment.close();}});
}
