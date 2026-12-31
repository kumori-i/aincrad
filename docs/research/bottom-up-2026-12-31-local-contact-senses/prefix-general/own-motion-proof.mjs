const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const req=(x,y)=>x?.type===y?.type&&x?.targetId===y?.targetId&&typeof x?.type==='string'&&typeof x?.targetId==='string';
export function ownMotionProof(s,c){
 const p=c?.completion,token=p?.token,ev=c?.liveEvent,e=c?.liveExperiment,work=ev?.details?.result?.handling;
 if(s?.observer!==s?.peer||c?.actorId!==s.observer||token?.actor!==s.observer||token.epoch!==s.epoch||c.start.scene!==s.scene||c.end.scene!==s.scene||!equal(token,c.begin?.token)||!equal(token,c.dispatch?.token))return null;
 if(c.begin.kind!=='request'||c.dispatch.kind!=='dispatch-return'||!c.dispatch.admitted||c.dispatch.threw||p.kind!=='completion'||p.link!=='exact-active-or-synchronous-request'||!req(c.request,c.dispatch.normalizedRequest)||!req(c.request,p.request)||!req(c.request,ev?.details?.action))return null;
 if(!(c.begin.recordSequence<c.dispatch.recordSequence&&c.dispatch.recordSequence<p.recordSequence)||!Number.isSafeInteger(p.eventId)||e?.actionId!==p.eventId||ev?.id!==p.eventId||ev.at!==p.end.at||e.at!==p.end.at||e.primitive!==c.request.type||e.targetId!==c.request.targetId)return null;
 if(!(p.result.durationSeconds>0)||work?.source!=='experienced'||work.activeActionSeconds!==p.result.durationSeconds||e.durationSeconds!==p.result.durationSeconds||ev.details.result.durationSeconds!==p.result.durationSeconds)return null;
 if(!(c.t>=s.begin&&c.t<s.first&&c.endTick>s.last&&c.endTick<=s.end))return null;
 return {actor:s.observer,epoch:s.epoch,scene:s.scene,end:s.end,event:p.eventId,command:c.request.type};
}
