const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function immediateOwnRefusal(scope,e,proof){
 const b=proof?.begin,c=proof?.completion,d=proof?.dispatch,t=b?.token;
 if(!scope||!e||!t||e.actor!==scope.actor||e.epoch!==scope.epoch||t.actor!==scope.actor||t.session!==scope.session||t.epoch!==scope.epoch||!same(t,c?.token)||!same(t,d?.token)||b.kind!=='request'||c.kind!=='completion'||d.kind!=='dispatch-return'||b.start?.epoch!==scope.epoch||c.end?.epoch!==scope.epoch||b.start.scene!==scope.scene||c.end.scene!==scope.scene||b.start.at!==c.end.at||!(b.recordSequence<c.recordSequence&&c.recordSequence<d.recordSequence)||!same(c.request,e.action)||c.link!=='exact-active-or-synchronous-request'||d.admitted!==false||d.synchronousCompletion!==true||d.normalizedRequest!==null||d.threw!==false||d.result?.ok!==false||c.result?.ok!==false||d.result.eventId!==c.eventId||!Number.isSafeInteger(c.eventId)||Number(c.result.durationSeconds??0)!==0||Number(c.result.distance??0)!==0)return null;
 return {event:c.eventId,t:e.t};
}
