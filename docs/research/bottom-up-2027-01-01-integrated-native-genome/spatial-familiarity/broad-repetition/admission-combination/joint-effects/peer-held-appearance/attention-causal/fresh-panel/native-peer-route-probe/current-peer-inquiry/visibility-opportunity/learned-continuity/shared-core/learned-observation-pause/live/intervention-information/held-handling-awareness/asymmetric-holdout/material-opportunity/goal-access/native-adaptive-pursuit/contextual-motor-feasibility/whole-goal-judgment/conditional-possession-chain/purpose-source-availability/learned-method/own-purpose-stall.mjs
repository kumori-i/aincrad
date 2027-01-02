// Purpose-level local access evidence across different proposed endpoints.
// A different destination label can share the same first observed physical
// step. This diagnostic does not say the source is impossible or authorize
// a switch. The individual must later have a genuinely supported alternative.
export const PURPOSE_STALL_RULES=Object.freeze({window:3,maxGapSeconds:60,localRadius:40,minimumRepeatedEntry:2,maximumNonprogress:2});
const R=PURPOSE_STALL_RULES,K=['actor','session','epoch','scene'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),match=(s,r)=>r&&K.every(k=>s[k]===r[k]),pt=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),finite=Number.isFinite;
export function purposeStall(scope,q,history){
 const no=(reason,extra={})=>({reason,authority:false,...extra});
 if(!match(scope,q)||!Array.isArray(history)||!finite(q.at)||!pt(q.position)||!q.anchor||!pt(q.anchor.position)||!q.options?.[0]?.prefix?.length||!pt(q.options[0].prefix[0]))return no('invalid-current-purpose');
 const first=q.options[0].prefix[0],xs=[];let until=q.at;
 const records=history.filter(r=>match(scope,r)&&r.endAt<q.at);
 for(let i=records.length-1;i>=0&&xs.length<R.window;i--){
  const r=records[i];if(r.goal!==q.goal||r.anchor?.source!==q.anchor.source||!same(r.anchor.position,q.anchor.position)||r.ok!==false||r.outcome!=='paid-uncompleted'||!finite(r.paid)||r.paid<=0||!pt(r.start)||!pt(r.end)||until-r.endAt>R.maxGapSeconds||d(r.start,q.position)>R.localRadius||d(r.start,q.anchor.position)-d(r.end,q.anchor.position)>R.maximumNonprogress)break;
  xs.unshift(r);until=r.startAt;
 }
 if(xs.length<R.window)return no('insufficient-local-purpose-history',{count:xs.length});
 const closure=d(xs[0].start,q.anchor.position)-d(xs.at(-1).end,q.anchor.position),matching=xs.filter(r=>r.prefix?.length&&same(r.prefix[0],first));
 if(closure>R.maximumNonprogress)return no('recent-purpose-progress',{closure});
 if(matching.length<R.minimumRepeatedEntry)return no('current-initial-step-not-repeated',{events:xs.map(r=>r.event),matching:matching.map(r=>r.event)});
 return no('repeated-shared-entry-stall',{events:xs.map(r=>r.event),baseFailures:matching.map(r=>r.event),closure,paid:xs.reduce((s,r)=>s+r.paid,0),distinctEndpoints:new Set(xs.map(r=>JSON.stringify(r.action))).size,distinctSightTimes:new Set(xs.map(r=>r.anchor.seenAt)).size});
}
