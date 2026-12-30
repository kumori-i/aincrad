const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),finite=Number.isFinite;
const id=x=>typeof x==='string'&&x.length>0;
const fp=o=>o?.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
const point=o=>finite(o?.position?.x)&&finite(o?.position?.y)&&finite(o?.radius)&&o.radius>0;
const dist=(a,b)=>Math.hypot(a.position.x-b.position.x,a.position.y-b.position.y);
const gap=(a,b)=>dist(a,b)-a.radius-b.radius;
export function relationBand(a,b){const g=gap(a,b);return g>=-.05&&g<=.05?'touching':g>=.25&&g<=3?'separated':null;}
function visible(os){return Array.isArray(os)&&os.length>=2&&os.length<=128&&new Set(os.map(o=>o.id)).size===os.length&&os.every(o=>id(o.id)&&point(o)&&fp(o)&&o.motion==='still'&&Number.isSafeInteger(o.count)&&o.count>0);}
function matchBody(a,b){return a&&b&&a.id===b.id&&fp(a)===fp(b)&&a.radius===b.radius&&a.count===b.count&&a.motion===b.motion;}
function exactPose(a,b){return matchBody(a,b)&&same(a.position,b.position);}
export function pairContext(objects,target){
 if(!visible(objects))return null;
 const a=objects.find(o=>o.id===target);if(!a)return null;
 const other=objects.filter(o=>o!==a).map(o=>({o,g:gap(a,o)})).sort((x,y)=>x.g-y.g);
 if(!other.length||other.length>1&&other[1].g-other[0].g<.25)return null;
 const b=other[0].o,band=relationBand(a,b);if(!band)return null;
 return {subject:a,neighbor:b,band,key:JSON.stringify([fp(a),fp(b),band,a.radius,b.radius])};
}
export function attestedRelation(actor,r){
 const {begin,dispatch,completion:c,event,request:q,start,end,settled}=r??{}, token=c?.token;
 const reject=reason=>({ok:false,reason});
 if(token?.actor!==actor||!id(token.session)||!Number.isSafeInteger(token.epoch)||!Number.isSafeInteger(token.sequence)||token.sequence<1||!same(token,begin?.token)||!same(token,dispatch?.token)||!same(token,event?.token))return reject('actor-token');
 if(begin.kind!=='request'||dispatch.kind!=='dispatch-return'||c.kind!=='completion'||dispatch.admitted!==true||dispatch.threw!==false||!(begin.sequence<dispatch.sequence&&dispatch.sequence<c.sequence)||!id(q?.type)||!id(q?.targetId)||!same(q,dispatch.request)||!same(q,c.request)||!same(q,event.request))return reject('receipt-link');
 const result=c.result;
 if(result?.ok!==true||!finite(result.durationSeconds)||result.durationSeconds<=0||!same(result,event.result)||event.id!==c.eventId||!Number.isSafeInteger(event.id)||event.id<1||event.handling?.source!=='experienced'||event.handling.activeActionSeconds!==result.durationSeconds)return reject('paid-proof');
 const snapshots=[start,end,settled];
 if(snapshots.some(v=>v?.actor!==actor||v.session!==token.session||v.epoch!==token.epoch||v.scene!==start.scene||!finite(v.elapsed)||!finite(v.effort)||!visible(v.objects))||begin.at!==start.elapsed||c.at!==end.elapsed||event.at!==end.elapsed||end.elapsed-start.elapsed!==result.durationSeconds||end.effort-start.effort!==result.durationSeconds||settled.elapsed-end.elapsed!==1||settled.effort!==end.effort)return reject('scope-or-clock');
 if(!same(end.objects,settled.objects)||start.objects.length!==end.objects.length)return reject('unsettled-or-visibility-change');
 const before=pairContext(start.objects,q.targetId),after=pairContext(end.objects,q.targetId);
 if(!before||!after||before.neighbor.id!==after.neighbor.id||before.subject.id!==after.subject.id)return reject('ambiguous-pair');
 for(const o of start.objects){const n=end.objects.find(x=>x.id===o.id);if(!matchBody(o,n)||o.id!==q.targetId&&!exactPose(o,n))return reject('other-body-or-identity-change');}
 const changed=before.band!==after.band,unchanged=exactPose(before.subject,after.subject)&&before.band===after.band;
 if(!changed&&!unchanged)return reject('unknown-relation-change');
 if(changed&&exactPose(before.subject,after.subject))return reject('no-relative-motion');
 return {ok:true,kind:changed?'change':'unchanged',actor,token:structuredClone(token),event:event.id,at:end.elapsed,verb:q.type,target:q.targetId,neighbor:before.neighbor.id,cue:before.key,from:before.band,to:after.band,paidSeconds:result.durationSeconds};
}
