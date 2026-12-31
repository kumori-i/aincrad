import {cue,distance} from './visual-context.mjs';
const str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite,point=p=>p&&finite(p.x)&&finite(p.y);
const sameScope=(q,s)=>q.actor===s.actor&&q.epoch===s.epoch&&q.scene===s.scene;
export const DELAYED_SOCIAL_RULES=Object.freeze({pendingLimit:16,observedLimit:64,maxAgeTicks:3600});
export function createDelayedSocialMemory(scope,{attestRefusal=()=>null}={}){
 if(typeof attestRefusal!=='function')throw new TypeError('invalid own refusal attestation port');
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch))throw new TypeError('invalid social prediction scope');
 const s=Object.freeze({actor:scope.actor,session:scope.session,epoch:scope.epoch,scene:scope.scene});
 let previous=null,pending=[],observed=[],closed=false,sequence=0;const stats={registered:0,observed:0,contradictions:0};
 const add=k=>stats[k]=(stats[k]??0)+1;
 const object=(f,r)=>f.objects?.find(o=>o.id===r.source&&o.scene===s.scene&&cue(o)===r.cue&&o.motion==='still'&&o.count>0);
 const grip=(f,r)=>f.grips?.some(g=>g.visibility==='occupied'&&g.body?.id===r.source&&cue(g.body)===r.cue);
 const retire=(r,reason)=>{add('retired:'+reason);pending=pending.filter(x=>x.id!==r.id);};
 function register(record,frame,ownActiveTargets=[]){
  if(closed||!sameScope(frame,s)||!str(frame.peer?.id)||!frame.awake||record.actor!==s.actor||record.peer!==frame.peer.id||record.t!==frame.t||previous?.t!==frame.t||frame.peerLocalContact?.visibility!=='radius'||!str(record.prediction?.motor)||record.prediction.candidates?.length!==1){add('rejected:scope-or-ambiguous');return null;}
  const c=record.prediction.candidates[0],r={...s,id:++sequence,peer:record.peer,source:c.target,cue:c.cue,motor:record.prediction.motor,expected:record.prediction.tentative??null,queryT:frame.t,queryAt:frame.at,disappearance:null,nonphysicalRefusals:[]};
  if(!str(r.source)||!str(r.cue)||!object(frame,r)||grip(frame,r)||ownActiveTargets.includes(r.source)||pending.some(p=>p.peer===r.peer&&p.source===r.source)){add('rejected:unavailable-own-or-duplicate');return null;}
  if(pending.length>=DELAYED_SOCIAL_RULES.pendingLimit)retire(pending[0],'capacity');pending.push(r);stats.registered++;return structuredClone(r);
 }
 function ownAction(e,proof){
  if(closed||e.actor!==s.actor||e.epoch!==s.epoch||!Number.isSafeInteger(e.t)||!str(e.action?.targetId))return;
  for(const r of [...pending])if(e.t>=r.queryT&&e.action.targetId===r.source){
   const refusal=attestRefusal(s,e,proof);
   if(refusal&&Number.isSafeInteger(refusal.event)&&refusal.t===e.t){if(!r.nonphysicalRefusals.some(x=>x.event===refusal.event)){r.nonphysicalRefusals.push(refusal);add('own-nonphysical-refusal');}}
   else retire(r,'own-intervention');
  }
 }
 function frame(f){
  if(closed||!sameScope(f,s)||!Number.isSafeInteger(f.t)||!finite(f.at)){for(const r of [...pending])retire(r,'scope');previous=null;return [];}
  const results=[];
  for(const r of [...pending]){
   if(f.t-r.queryT>DELAYED_SOCIAL_RULES.maxAgeTicks){retire(r,'expired');continue;}
   if(!previous||f.t-previous.t!==15||!f.awake||!previous.awake||f.peer?.id!==r.peer||previous.peer?.id!==r.peer){retire(r,'visibility-gap');continue;}
   if(!r.disappearance){
    const before=object(previous,r),after=object(f,r);
    if(previous.peerLocalContact?.visibility==='radius'&&f.peerMotor?.visibility==='still'&&f.peerLocalContact?.visibility!=='radius'){
     if(after){retire(r,'target-remained-visible');continue;}
     if(!before||!point(previous.position)||!point(f.position)||!point(previous.peer.position)||!point(f.peer.position)||distance(previous.position,f.position)>1e-8||distance(previous.peer.position,f.peer.position)>1e-8||grip(previous,r)){retire(r,'unqualified-disappearance');continue;}
     r.disappearance={t:f.t,at:f.at,lastVisible:previous.t,position:structuredClone(before.position)};
    }else if(!after){retire(r,'disappeared-without-boundary');continue;}
   }
   if(r.disappearance){
    if(object(f,r)){retire(r,'reappeared-free');continue;}
    if(grip(f,r)){
     const out={...r,t:f.t,at:f.at,delayTicks:f.t-r.disappearance.t,effect:'custody-observed',provenance:'tentative-observation',uncertain:true,contradiction:r.expected!==null&&r.expected!=='custody-acquired'};
     stats.observed++;if(out.contradiction)stats.contradictions++;observed.push(out);if(observed.length>DELAYED_SOCIAL_RULES.observedLimit)observed.shift();results.push(structuredClone(out));pending=pending.filter(x=>x.id!==r.id);
    }
   }
  }
  previous=structuredClone(f);return results;
 }
 return Object.freeze({register,ownAction,frame,stats:()=>({...stats,pending:pending.length}),inspect:()=>structuredClone({pending,observed}),close(){closed=true;pending=[];observed=[];previous=null;}});
}
