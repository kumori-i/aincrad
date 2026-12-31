import {anticipatePeerEffect} from './peer-anticipation.mjs';
import {createDelayedSocialMemory} from './delayed-refusal-memory.mjs';
import {outcomes} from './native-prediction-port.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createNativeSocialAnticipationPort(scope,model){
 if(!scope||typeof scope.actor!=='string'||typeof scope.session!=='string'||!Number.isSafeInteger(scope.epoch)||!model||typeof model.predict!=='function'||typeof model.inspect!=='function')throw new TypeError('invalid private social anticipation port');
 const s=Object.freeze({actor:scope.actor,session:scope.session,epoch:scope.epoch});let scene=null,memory=null,closed=false,decisions=[],rows=new Map(),active=new Map(),seen=new Map(),lastDecision=-Infinity;
 const stats={predicted:0,registered:0,observed:0,contradictions:0,frames:0,scopeRejected:0};
 function bind(x){if(scene===x)return;memory?.close();if(scene!==null){active.clear();seen.clear();}scene=x;memory=createDelayedSocialMemory({...s,scene});}
 function noteDecision(d){if(closed||d?.actor!==s.actor||d.epoch!==s.epoch||!Number.isSafeInteger(d.t)||d.t<=lastDecision){stats.scopeRejected++;return false;}lastDecision=d.t;decisions.push(structuredClone(d));return true;}
 function capture(x){
  const r=x?.row,t=r?.token;
  if(closed||x.actorId!==s.actor||t?.actor!==s.actor||t.session!==s.session||t.epoch!==s.epoch||!Number.isSafeInteger(x.t)){stats.scopeRejected++;return false;}
  if(!rows.has(x.t))rows.set(x.t,[]);rows.get(x.t).push(structuredClone(r));
  const k=JSON.stringify(t);
  if(r.kind==='dispatch-return'&&r.admitted&&r.normalizedRequest?.targetId)active.set(k,r.normalizedRequest.targetId);
  if(r.kind==='completion'||r.kind==='censored')active.delete(k);
  return true;
 }
 function flush(t){
  if(closed||!Number.isSafeInteger(t))return;
  const current=decisions.filter(d=>d.t<=t);decisions=decisions.filter(d=>d.t>t);
  for(const d of current){
   const rs=rows.get(d.t)??[],bs=rs.filter(r=>r.kind==='request'),cs=rs.filter(r=>r.kind==='completion'&&same(r.request,d.action)),ds=rs.filter(r=>r.kind==='dispatch-return');
   const proof=bs.length===1&&cs.length===1&&ds.length===1?{begin:bs[0],completion:cs[0],dispatch:ds[0]}:null;
   memory?.ownAction(d,proof);
  }
  for(const k of rows.keys())if(k<=t)rows.delete(k);
 }
 function frame(f,radialQueries=[]){
  if(closed||f?.actor!==s.actor||f.epoch!==s.epoch||typeof f.scene!=='string'||!Number.isSafeInteger(f.t)){stats.scopeRejected++;return null;}
  bind(f.scene);stats.frames++;
  const observed=memory.frame(f),predictions=[],registrations=[];
  stats.observed+=observed.length;stats.contradictions+=observed.filter(r=>r.contradiction).length;
  for(const r of radialQueries){
   if(r.actor!==s.actor||r.t!==f.t||r.scene!==f.scene||f.peerLocalContact?.visibility!=='radius'||r.all?.reason!=='tentative-consistent-prefix'||!r.all.label)continue;
   const k=r.peer+'|'+r.begin;if(seen.has(k))continue;seen.set(k,f.t);if(seen.size>128)seen.delete(seen.keys().next().value);
   const sequence=1+Math.max(0,...model.inspect().map(x=>x.sequence)),prediction=anticipatePeerEffect(f,r,{...s,scene},sequence,model,outcomes),record={actor:s.actor,peer:r.peer,t:r.t,begin:r.begin,prediction};
   stats.predicted++;predictions.push(record);
   const ownActiveTargets=[...active.values()],registered=memory.register(record,f,ownActiveTargets);if(registered){stats.registered++;registrations.push({r:registered,ownActiveTargets});}
  }
  return {predictions,registrations,observed};
 }
 return Object.freeze({noteDecision,capture,flush,frame,stats:()=>({...stats,memory:memory?.stats()??null}),inspect:()=>memory?.inspect()??{pending:[],observed:[]},close(){if(closed)return;closed=true;memory?.close();decisions=[];rows.clear();active.clear();seen.clear();}});
}
