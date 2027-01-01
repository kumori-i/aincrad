// A portable numerical profile over the shared observed-window DNA.
import {createOwnObservedWindowPredictor} from './own-observed-window-predictor.mjs';
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch),match=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),no=reason=>({reason,authority:false});
export const VISIBILITY_CONTINUITY_RULES=Object.freeze({priorMass:3,distanceBands:Object.freeze([.5,.8]),motionThreshold:.025,sourceLimit:64});
const R=VISIBILITY_CONTINUITY_RULES;
function profile(x){
 if(!Number.isFinite(x?.rangeFraction)||x.rangeFraction<0||x.rangeFraction>1+1e-9||!(x.radialFractionPerSecond===null||Number.isFinite(x.radialFractionPerSecond)))return null;
 const d=x.rangeFraction<R.distanceBands[0]?'inner':x.rangeFraction<R.distanceBands[1]?'middle':'edge',v=x.radialFractionPerSecond;
 return {d,m:v===null?'unknown':v>R.motionThreshold?'receding':v<-R.motionThreshold?'approaching':'steady'};
}
export function createOwnVisibilityContinuityMemory(scope,horizonTicks,attest){
 if(!valid(scope)||!stamp(horizonTicks)||!horizonTicks||typeof attest!=='function')throw new TypeError('invalid private visibility scope');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]])));let allow=null,last=-1,closed=false;
 const core=createOwnObservedWindowPredictor(s,horizonTicks,(_,x)=>x===allow?x:null);
 function receive(r){
  if(closed)return no('closed');const x=attest(s,r);
  if(!x||!same(x,r)||!match(s,x)||x.authority!==false||x.provenance!=='own-visible-continuity-observation'||!str(x.source)||!stamp(x.startTick)||!stamp(x.recognizedTick)||x.recognizedTick!==x.startTick+horizonTicks||x.recognizedTick<last||x.visibleAtStart!==true||x.complete!==true||typeof x.loss!=='boolean')return no('unverified-or-foreign-window');
  const p=profile(x.features);if(!p)return no('invalid-own-features');
  const g={...s,source:x.source,startTick:x.startTick,recognizedTick:x.recognizedTick,observedAtStart:true,complete:true,eventOccurred:x.loss,context:{coarse:p.d,fine:p.m},provenance:'own-observed-window',authority:false};
  allow=g;const z=core.receive(g);allow=null;if(z.reason!=='retained-own-observed-window')return no(z.reason==='capacity'?'source-capacity':z.reason);
  last=x.recognizedTick;return {reason:'retained-own-visibility-window',authority:false,bucket:p,loss:x.loss,count:z.count};
 }
 function predict(q){
  if(closed||!match(s,q)||!str(q.source)||!stamp(q.t)||q.t<=last||q.visible!==true)return no('scope-stale-or-unseen');
  const p=profile(q.features);if(!p)return no('invalid-own-features');
  const z=core.predict({...s,source:q.source,t:q.t,observed:true,context:{coarse:p.d,fine:p.m}});
  if(z.reason==='no-earlier-complete-window')return {reason:z.reason,authority:false,uncertain:true,general:null,distance:null,specific:null};
  if(z.reason!=='own-observed-window-estimate')return no(z.reason==='scope-stale-or-unobserved'?'scope-stale-or-unseen':z.reason);
  return {reason:'own-observed-continuity-estimate',authority:false,uncertain:true,bucket:p,general:z.general,distance:z.coarse,specific:z.specific,sourceHistorySaturated:z.historySaturated};
 }
 function inspect(){const z=core.inspect(),loss=x=>({count:x.count,loss:x.event});return {scope:z.scope,horizonTicks:z.horizonTicks,total:loss(z.total),distances:z.coarse.map(([k,v])=>[k,loss(v)]),specifics:z.specific.map(([k,v])=>[JSON.parse(k).join('|'),loss(v)]),sourceCount:z.sourceCount,saturated:z.saturated};}
 return Object.freeze({receive,predict,inspect,close(){closed=true;core.close();}});
}
