// Trusted receipt adapter, independent of the physics implementation.
// Its only inputs are completed action and sensor observations, not engine
// orientation, hidden limits, inertial parameters, or an intended motion.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),finite=Number.isFinite,id=x=>typeof x==='string'&&x.length>0;
const motors=['pulse-a','pulse-b'],active=40,settle=80,dt=.025;
const reject=reason=>({ok:false,reason});
const sampleValid=s=>s&&finite(s.angle)&&Math.abs(s.angle)<=1&&finite(s.velocity)&&Math.abs(s.velocity)<5&&typeof s.contact==='boolean';
const valid=xs=>Array.isArray(xs)&&xs.length===12&&xs.every(x=>x&&id(x.id)&&sampleValid(x)&&typeof x.appearance?.shell==='string'&&typeof x.appearance?.finish==='string')&&new Set(xs.map(x=>x.id)).size===xs.length;
function contextFor(xs,target){
 if(!valid(xs))return null;const x=xs.find(x=>x.id===target);
 // Coarse proprioception; no sign of the hidden allowed direction at rest.
 return x&&Math.abs(x.velocity)<.025?JSON.stringify([x.appearance.shell,x.appearance.finish,Math.abs(x.angle)<.03?'center':x.angle>0?'positive':'negative',x.contact]):null;
}
function attest(actor,r){
 const {begin:b,dispatch:d,completion:c,event:e,request:q,start:s,end:n,settled:z,trace:p}=r??{},t=c?.token;
 if(t?.actor!==actor||!id(t.session)||!Number.isSafeInteger(t.epoch)||!Number.isSafeInteger(t.sequence)||t.sequence<1||!same(t,b?.token)||!same(t,d?.token)||!same(t,e?.token))return reject('scope');
 if(b?.kind!=='request'||d?.kind!=='dispatch-return'||c?.kind!=='completion'||!d.admitted||d.threw!==false||!(b.sequence<d.sequence&&d.sequence<c.sequence)||!motors.includes(q?.type)||!id(q.targetId)||!same(q,d.request)||!same(q,c.request)||!same(q,e?.request))return reject('link');
 if(c?.result?.ok!==true||c.result.durationSeconds!==1||!same(c.result,e.result)||e.id!==c.eventId||!Number.isSafeInteger(e.id)||e.id<1||e.handling?.source!=='experienced'||e.handling.activeActionSeconds!==1)return reject('paid');
 if([s,n,z].some(v=>v?.actor!==actor||v.session!==t.session||v.epoch!==t.epoch||v.scene!==s.scene||!Number.isSafeInteger(v.ticks)||v.elapsed!==v.ticks*dt||!finite(v.effort)||!finite(v.energy)||!valid(v.joints))||b.at!==s.ticks||c.at!==n.ticks||e.at!==n.ticks||n.ticks-s.ticks!==active||z.ticks-n.ticks!==settle||n.effort-s.effort!==1||z.effort!==n.effort||n.energy<=s.energy||z.energy!==n.energy)return reject('clock-or-effort');
 const a=s.joints.find(x=>x.id===q.targetId),end=n.joints.find(x=>x.id===q.targetId),last=z.joints.find(x=>x.id===q.targetId);
 if(!a||!end||!last||!same(a.appearance,end.appearance)||!same(a.appearance,last.appearance)||s.joints.some(x=>x.id!==a.id&&(!same(x,n.joints.find(y=>x.id===y.id))||!same(x,z.joints.find(y=>x.id===y.id)))))return reject('identity');
 const match=(x,y)=>x.angle===y.angle&&x.velocity===y.velocity&&x.contact===y.contact;
 if(!Array.isArray(p)||p.length!==active+settle+1||!p.every((x,i)=>sampleValid(x)&&x.step===i&&x.tick===s.ticks+i&&x.activation===(i===0||i>active?0:q.type===motors[0]?1:-1)&&finite(x.energy)&&(i===0||i<=active?i===0||x.energy>p[i-1].energy:x.energy===p[i-1].energy))||!match(p[0],a)||!match(p[active],end)||!match(p.at(-1),last)||p[0].energy!==s.energy||p[active].energy!==n.energy||p.at(-1).energy!==z.energy)return reject('sensor-trace');
 const cue=contextFor(s.joints,a.id);if(!cue||Math.abs(last.velocity)>=.025)return reject('unsettled');
 const displacement=last.angle-a.angle,excursion=Math.max(...p.map(x=>Math.abs(x.angle-a.angle)));
 const kind=Math.abs(displacement)>=.1?'change':excursion<1e-6&&same(a,last)?'unchanged':null;
 if(!kind)return reject('uncertain');
 return {ok:true,actor,token:structuredClone(t),event:e.id,at:z.elapsed,target:a.id,verb:q.type,cue,kind,paidSeconds:c.result.durationSeconds,displacement,energy:Math.round((n.energy-s.energy)*1e6)/1e6};
}
export const hingeAdapter=Object.freeze({attest,contextFor});
