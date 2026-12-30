const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),finite=Number.isFinite,id=x=>typeof x==='string'&&x.length>0;
const point=p=>finite(p?.x)&&finite(p?.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const validLocal=s=>s&&point(s.position)&&Array.isArray(s.objects)&&s.objects.length>=2&&s.objects.length<=128&&new Set(s.objects.map(o=>o.id)).size===s.objects.length&&s.objects.every(o=>id(o.id)&&point(o.position)&&finite(o.radius)&&o.radius>0&&o.motion==='still'&&o.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')&&Number.isSafeInteger(o.count)&&o.count>0&&dist(o.position,s.position)<=18)&&Array.isArray(s.exits)&&s.exits.length<=2&&new Set(s.exits.map(e=>e.id)).size===s.exits.length&&s.exits.every(e=>id(e.id)&&point(e.position)&&point(e.direction)&&Math.abs(e.direction.x)===1&&e.direction.y===0&&Math.abs(e.position.x-s.position.x-10*e.direction.x)<1e-8&&e.position.y===s.position.y);
export function attestTravel(actor,r){
 const {begin,dispatch,completion:c,event,request:q,start,end,settled,path}=r??{},token=c?.token,reject=reason=>({ok:false,reason});
 if(q?.type!=='move'||!id(q?.targetId)||token?.actor!==actor||!id(token.session)||!Number.isSafeInteger(token.epoch)||!Number.isSafeInteger(token.sequence)||token.sequence<1||!same(token,begin?.token)||!same(token,dispatch?.token)||!same(token,event?.token))return reject('actor-token');
 if(begin.kind!=='request'||dispatch.kind!=='dispatch-return'||c.kind!=='completion'||dispatch.admitted!==true||dispatch.threw!==false||!(begin.sequence<dispatch.sequence&&dispatch.sequence<c.sequence)||!same(q,dispatch.request)||!same(q,c.request)||!same(q,event.request))return reject('receipt-link');
 const result=c.result;
 if(result?.ok!==true||result.durationSeconds!==4||!same(result,event.result)||event.id!==c.eventId||!Number.isSafeInteger(event.id)||event.id<1||event.handling?.source!=='experienced'||event.handling.activeActionSeconds!==4)return reject('paid-proof');
 if([start,end,settled].some(s=>!validLocal(s)||s.actor!==actor||s.session!==token.session||s.epoch!==token.epoch||s.scene!==start.scene||!finite(s.elapsed)||!finite(s.effort))||begin.at!==start.elapsed||c.at!==end.elapsed||event.at!==end.elapsed||end.elapsed-start.elapsed!==4||end.effort-start.effort!==4||settled.elapsed-end.elapsed!==1||settled.effort!==end.effort)return reject('scope-clock');
 if(!same(end.objects,settled.objects)||!same(end.position,settled.position)||!same(end.exits,settled.exits))return reject('unsettled');
 const exit=start.exits.find(o=>o.id===q.targetId);
 if(!exit||!Array.isArray(path)||path.length!==5||!same(path[0]?.position,start.position)||!same(path.at(-1)?.position,end.position)||path.some((p,i)=>!point(p.position)||p.at!==start.elapsed+i||p.position.x!==start.position.x+12*i*exit.direction.x||p.position.y!==start.position.y))return reject('motion');
 if(start.objects.some(o=>end.objects.some(n=>n.id===o.id&&!same(o,n))))return reject('overlap-change');
 return {ok:true,kind:'travel',actor,token:structuredClone(token),event:event.id,from:structuredClone(start.position),to:structuredClone(end.position),paidSeconds:4,target:q.targetId};
}
