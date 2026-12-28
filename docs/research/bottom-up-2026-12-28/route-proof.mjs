const finite=Number.isFinite;
export const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=p=>finite(p?.x)&&finite(p?.y);
export const cue=o=>{const a=o?.appearance;return a&&['shape','color','texture'].every(k=>typeof a[k]==='string')?JSON.stringify([a.shape,a.color,a.texture]):null;};
export function routeOpportunity(entry,c,reach){
 const {view,at,records,tried}=entry,origin=c.origin;
 if(!origin||c.action?.type!=='move'||!point(c.action.target))return {reason:'not-object-route'};
 if(!point(origin.position)||origin.scene!==view.scene||!finite(origin.observedAt)||origin.observedAt>at)return {reason:'invalid-origin'};
 const o=view.objects.find(o=>o.id===origin.objectId&&o.scene===view.scene);
 if(!o||!point(o.position)||!same(o.position,origin.position)||o.motion!=='still')return {reason:'not-current-stationary-observation'};
 const left=distance(view.position,o.position),progress=left-distance(c.action.target,o.position);
 if(left<=reach||progress<=20)return {reason:'not-closing-route',left,progress};
 if(!finite(o.count)||o.count<=0||!cue(o))return {reason:'no-nonempty-cue',left,progress};
 if(tried.includes(o.id))return {reason:'previously-tried',left,progress};
 const r=records.filter(r=>r.actor===view.actor&&r.epoch===view.epoch&&r.at<at&&r.kind==='change'&&r.target!==o.id&&r.cue===cue(o)).at(-1);
 if(!r)return {reason:'no-own-matching-experience',left,progress};
 return {reason:'qualifying',left,progress,evidence:r};
}
export function verifyMove(m,reach){
 const {entry,choice,begin,dispatch,completion,end}=m,o=choice.origin,token=completion?.token,at=entry.view;
 if(!o||!token||token.actor!==at.actor||token.epoch!==at.epoch||typeof token.session!=='string'||!same(token,begin?.token)||!same(token,dispatch?.token)||!same(choice.action,dispatch?.normalizedRequest)||!same(choice.action,completion?.request)||begin?.kind!=='request'||dispatch?.kind!=='dispatch-return'||completion?.kind!=='completion'||dispatch.admitted!==true||dispatch.threw!==false||completion.link!=='exact-active-or-synchronous-request'||!(begin.recordSequence<dispatch.recordSequence&&dispatch.recordSequence<completion.recordSequence)||begin.start?.at!==entry.at||begin.start?.scene!==at.scene||begin.start?.epoch!==at.epoch||!same(begin.start?.position,at.position)||end?.actor!==at.actor||end?.epoch!==at.epoch||end?.scene!==at.scene||completion.end?.scene!==at.scene||completion.end?.epoch!==at.epoch||completion.end?.at!==end.elapsed||!same(completion.end?.position,end.position))return {reason:'invalid-receipt'};
 const r=completion.result,left=distance(end.position,o.position),progress=distance(at.position,o.position)-left;
 if(!finite(r?.durationSeconds)||r.durationSeconds<=0||r.durationSeconds>end.elapsed-entry.at+1e-8||!finite(r.distance)||r.distance<=0)return {reason:'unpaid-movement',left,progress};
 const visible=end.objects.find(v=>v.id===o.objectId&&v.scene===at.scene&&v.motion==='still'&&same(v.position,o.position));
 if(r.ok!==true||r.code!=='ARRIVED')return {reason:'not-arrived',left,progress,visible:!!visible,code:r.code};
 if(!visible)return {reason:'source-no-longer-visible',left,progress};
 if(progress<=20)return {reason:'insufficient-progress',left,progress};
 return {reason:left<=reach?'reached':'partial-arrival',left,progress};
}
