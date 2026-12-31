const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),p=x=>Number.isFinite(x?.x)&&Number.isFinite(x?.y);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function routeQuery({begin,dispatch}){
 const t=begin?.token,r=dispatch?.normalizedRequest,s=begin?.start;
 if(begin?.kind!=='request'||dispatch?.kind!=='dispatch-return'||!t||!same(t,dispatch.token)||dispatch.admitted!==true||dispatch.threw!==false||dispatch.synchronousCompletion!==false||dispatch.result?.ok!==true||dispatch.result.code!=='STARTED'||r?.type!=='move'||r.duration!==undefined||!p(r.target)||!p(s?.position)||typeof s.scene!=='string'||s.epoch!==t.epoch||!Number.isFinite(s.at)||!Number.isSafeInteger(t.sequence)||!(begin.recordSequence<dispatch.recordSequence)||!same(dispatch.route?.endpoint,r.target)||!Number.isInteger(dispatch.route?.length)||dispatch.route.length<1)return null;
 return {actor:t.actor,session:t.session,epoch:t.epoch,sequence:t.sequence,scene:s.scene,motor:r.type,origin:s.position,target:r.target,at:s.at};
}
export function attestRoute(actor,{begin,dispatch,completion}){
 const q=routeQuery({begin,dispatch}),t=begin?.token,r=completion?.result,e=completion?.end;
 if(!q||q.actor!==actor||completion?.kind!=='completion'||!same(t,completion.token)||completion.link!=='exact-active-or-synchronous-request'||!same(dispatch.normalizedRequest,completion.request)||!(dispatch.recordSequence<completion.recordSequence)||e?.epoch!==q.epoch||e.scene!==q.scene||!p(e.position)||!Number.isFinite(e.at)||e.at<=q.at||!Number.isFinite(r?.durationSeconds)||r.durationSeconds<=0||r.durationSeconds>e.at-q.at+1e-8||!Number.isFinite(r.distance)||r.distance<0||!Number.isSafeInteger(completion.eventId)||completion.eventId<=0||!same(completion.route?.endpoint,q.target))return null;
 let effect;
 if(r.ok===true&&r.code==='ARRIVED'&&completion.arrival?.reported===true&&completion.arrival.scene===e.scene&&same(completion.arrival.position,e.position)&&dist(e.position,q.target)<=3&&completion.route.index===completion.route.length)effect='arrived';
 else if(r.ok===false&&r.code==='ROUTE_BLOCKED'&&completion.arrival===null&&completion.route.index<completion.route.length)effect='blocked';
 else return null;
 return {...q,startedAt:q.at,at:e.at,event:completion.eventId,effect,paid:r.durationSeconds};
}
