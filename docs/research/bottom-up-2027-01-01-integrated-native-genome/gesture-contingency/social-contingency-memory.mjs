// Private anticipation of a visible other body's response after my own
// personally sensed motion onset. No semantic gesture, partner intention,
// task reward, action selection or hidden outcome is supplied. Predictions
// are scored on later visible pose only; this is association, not causal
// proof of a response or communication.
export const SOCIAL_CONTINGENCY_RULES=Object.freeze({frameStep:15,quietFrames:4,horizonFrames:12,quietStride:240,limit:96,minSupport:3});
const R=SOCIAL_CONTINGENCY_RULES,keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,scopeOk=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,x)=>x&&keys.every(k=>x[k]===s[k]);
const vector=p=>p&&Number.isFinite(p.dx)&&Number.isFinite(p.dy);
const validPose=p=>p&&vector(p.origin)&&vector(p.tip)&&Number.isFinite(p.progress)&&p.progress>0&&p.progress<=1;
const motorOk=m=>m&&['still','pose','unknown'].includes(m.visibility)&& (m.visibility!=='pose'||m.geometry?.hands?.length===2);
function states(f){
 const g=f?.gesture,o=f?.ownMotor,p=f?.peerMotor;
 if(!g||g.at!==f.at||!motorOk(o)||!motorOk(p)||!['unknown','absent','pose'].includes(g.visibility)||!g.self||![0,1].includes(g.self.actionActive)||![0,1].includes(g.self.freeHandActive))return null;
 if(g.visibility==='pose'&&!validPose(g.pose)||g.visibility==='absent'&&g.pose!==null||g.self.freeHandPose&&(!validPose(g.self.freeHandPose)||!g.self.freeHandActive||!g.self.actionActive)||g.self.freeHandActive&&!g.self.actionActive)return null;
 const self=g.self.freeHandActive&&g.self.freeHandPose?'neutral-pose':o.visibility==='pose'?'contact-pose':!g.self.actionActive&&o.visibility==='still'?'quiet':'other';
 const peer=g.visibility==='unknown'||!vector(g.peer)||!str(f.peer)||p.visibility==='unknown'?'unknown':g.visibility==='pose'||p.visibility==='pose'?'pose':'quiet';
 const d=vector(g.peer)?Math.hypot(g.peer.dx,g.peer.dy):Infinity,band=d<=80?'near':d<=160?'local':'far';
 return {self,peer,band,active:g.self.actionActive===1};
}
const estimate=rows=>({n:rows.length,yes:rows.filter(x=>x.onset).length,p:(1+rows.filter(x=>x.onset).length)/(2+rows.length)});
export function createSocialContingencyMemory(scope){
 if(!scopeOk(scope))throw new TypeError('Invalid private social contingency scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));
 let records=[],pending=null,last=null,quiet=0,closed=false;const counts={};const note=k=>counts[k]=(counts[k]??0)+1;
 function cancel(reason,t){if(!pending)return null;const e={reason,authority:false,t,anchor:structuredClone(pending.anchor)};note('censored:'+reason);pending=null;return e;}
 function resolve(f,onset){const a=pending.anchor,recordsBefore=records.slice(),e={...a,endTick:f.t,endAt:f.at,onset,authority:false};
 const conditional=estimate(recordsBefore.filter(r=>r.band===a.band&&r.kind===a.kind)),prior=estimate(recordsBefore.filter(r=>r.band===a.band));
 // Forecast was frozen at anchor. A later scored row cannot enter its own hypothesis.
 if(JSON.stringify(conditional)!==JSON.stringify(a.conditional)||JSON.stringify(prior)!==JSON.stringify(a.prior))throw Error('noncausal social contingency history');
 records.push(e);if(records.length>R.limit)records.shift();pending=null;note('resolved:'+a.kind+':'+String(onset));return {reason:'resolved',authority:false,record:structuredClone(e)};}
 function observe(f){
  const no=reason=>({reason,authority:false});
  if(closed||!match(s,f)||!Number.isSafeInteger(f.t)||f.t<0||!Number.isFinite(f.at)||f.at<0||f.peer===s.actor)return [no('scope-or-clock')];
  if(!f.awake){if(pending){const e=cancel('scope-or-unawake',f?.t??null);last=null;quiet=0;return [e];}last=null;quiet=0;return [no('scope-or-unawake')];}
  const st=states(f);if(!st){const e=cancel('malformed',f.t);last=null;quiet=0;return e?[e]:[no('malformed')];}
  const events=[],priorLast=last,priorQuiet=quiet;
  if(priorLast&&f.t<=priorLast.t)return [no('nonmonotone')];
  const continuous=priorLast&&f.t-priorLast.t===R.frameStep&&f.at>priorLast.at&&f.peer===priorLast.peer;
  if(!continuous){const e=cancel('gap-or-peer',f.t);if(e)events.push(e);quiet=0;}
  if(st.peer==='unknown'){const e=cancel('unknown-peer',f.t);if(e)events.push(e);quiet=0;last={...st,t:f.t,at:f.at,peer:f.peer};return events.length?events:[no('unknown-peer')];}
  if(pending&&continuous){
   const a=pending.anchor;
   // After the initial signal ends, a new action or pose would confound
   // attribution to the initial observed motion. Quiet controls censor
   // immediately when our own motor starts; simultaneous onset is unknown.
   if(a.kind==='quiet'&&(st.active||st.self!=='quiet')||
      a.kind!=='quiet'&&(st.self==='neutral-pose'||st.self==='contact-pose')&&st.self!==a.kind||
      a.kind!=='quiet'&&pending.ended&&st.active){
     const e=cancel('new-own-work',f.t);if(e)events.push(e);
   }else{
    if(a.kind!=='quiet'&&!st.active)pending.ended=true;
    if(st.peer==='pose')events.push(resolve(f,true));
    else if(f.t-a.t>=R.horizonFrames*R.frameStep)events.push(resolve(f,false));
   }
  }
  const signal=(st.self==='neutral-pose'||st.self==='contact-pose')&&(!priorLast||priorLast.self!==st.self);
  const baseline=st.self==='quiet'&&f.t%R.quietStride===0;
  if(!pending&&continuous&&priorQuiet>=R.quietFrames&&st.peer==='quiet'&&(signal||baseline)){
   const kind=signal?st.self:'quiet',eligible=records.filter(x=>x.band===st.band),conditional=estimate(eligible.filter(x=>x.kind===kind)),prior=estimate(eligible);
   const anchor={...s,t:f.t,at:f.at,peer:f.peer,kind,band:st.band,conditional,prior,supported:conditional.n>=R.minSupport&&prior.n-conditional.n>=R.minSupport};
   pending={anchor,ended:false};note('anchor:'+kind);events.push({reason:'anchor',authority:false,anchor:structuredClone(anchor)});
  }
  quiet=st.peer==='quiet'?(continuous&&priorLast?.peerState==='quiet'?priorQuiet+1:1):0;
  last={...st,peerState:st.peer,t:f.t,at:f.at,peer:f.peer};
  return events.length?events:[no('no-new-episode')];
 }
 return Object.freeze({observe,inspect:()=>structuredClone(records),stats:()=>({counts:{...counts},retained:records.length,pending:pending?structuredClone(pending.anchor):null}),close(){const e=cancel('scope-ended',last?.t??null);closed=true;records=[];last=null;quiet=0;return e;}});
}
