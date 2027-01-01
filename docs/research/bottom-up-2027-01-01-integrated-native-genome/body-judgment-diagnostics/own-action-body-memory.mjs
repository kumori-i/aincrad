// Private categorical forecast conditioned on an actually experienced
// motor/action and own starting body sensation. Host attests a paid
// uninterrupted observation window and later receipt; no body stocks,
// task reward, private peer state, or motor-specific effect supplied.
export const OWN_ACTION_BODY_RULES=Object.freeze({horizon:30,limit:64,priorChange:.1,priorMass:4,minMatched:2,maxDimensions:32});
const R=OWN_ACTION_BODY_RULES,str=x=>typeof x==='string'&&x.length>0&&x.length<=128,time=x=>Number.isFinite(x)&&x>=0,keys=['actor','session','epoch','scene'],same=(s,r)=>r&&keys.every(k=>s[k]===r[k]);
function distribution(from,past){
 const state=past.filter(r=>r.from===from),change=rs=>rs.filter(r=>r.from!==r.after),g=change(past),s=change(state),mass=R.priorMass;
 const pg=(g.length+mass*R.priorChange)/(past.length+mass),ps=(s.length+mass*pg)/(state.length+mass);
 const states=[from,...new Set(past.flatMap(r=>[r.from,r.after]).filter(x=>x!==from))].sort();states.splice(states.indexOf(from),1);states.unshift(from);states.push(null);
 const alt=states.slice(1),dest=g.filter(r=>r.after!==from),general=alt.map(x=>(dest.filter(d=>d.after===x).length+mass/alt.length)/(dest.length+mass)),specific=alt.map((x,i)=>(s.filter(d=>d.after===x).length+mass*general[i])/(s.length+mass));
 return {states,persistence:[1,...alt.map(()=>0)],motor:[1-pg,...general.map(x=>pg*x)],context:[1-ps,...specific.map(x=>ps*x)],motorCount:past.length,matchedCount:state.length,matchedChanges:s.length};
}
export function createOwnActionBodyMemory(scope,dimensions,attest){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||!Array.isArray(dimensions)||!dimensions.length||dimensions.length>R.maxDimensions||new Set(dimensions).size!==dimensions.length||dimensions.some(d=>!str(d)||d==='activity')||typeof attest!=='function')throw TypeError('invalid action/body scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]]))),dims=[...dimensions],bodyOk=b=>b&&dims.every(d=>str(b[d])),body=b=>Object.fromEntries(dims.map(d=>[d,b[d]]));let records=[],last=-1,lastEvent=0,closed=false;
 function receive(evidence){
  if(closed)return null;const r=attest(s.actor,evidence);
  if(!same(s,r)||!str(r.motor)||!str(r.episode)||!Number.isSafeInteger(r.event)||r.event<=lastEvent||!time(r.startedAt)||!time(r.at)||!time(r.endedAt)||!time(r.recognizedAt)||
   !(r.startedAt<r.at&&Math.abs(r.endedAt-r.at-R.horizon)<1e-8&&r.endedAt<r.recognizedAt&&r.recognizedAt>=last)||
   !Number.isFinite(r.paid)||r.paid+1e-8<R.horizon||r.paid>r.recognizedAt-r.startedAt+1e-8||!bodyOk(r.before)||!bodyOk(r.after)||records.some(x=>x.episode===r.episode))return null;
  const row={...s,motor:r.motor,episode:r.episode,event:r.event,startedAt:r.startedAt,at:r.at,endedAt:r.endedAt,recognizedAt:r.recognizedAt,paid:r.paid,before:body(r.before),after:body(r.after)};
  records.push(row);last=r.recognizedAt;lastEvent=r.event;if(records.length>R.limit)records.shift();return structuredClone(row);
 }
 function predict(q){
  if(closed||!same(s,q)||!str(q.motor)||!str(q.episode)||!time(q.at)||!bodyOk(q.body))return null;
  const prior=records.filter(r=>r.recognizedAt<q.at&&r.motor===q.motor&&r.episode!==q.episode);
  return {authority:false,motor:q.motor,at:q.at,estimates:Object.fromEntries(dims.map(d=>[d,distribution(q.body[d],prior.map(r=>({from:r.before[d],after:r.after[d]})))])),priorEvents:prior.map(r=>r.event)};
 }
 return Object.freeze({receive,predict,inspect:()=>structuredClone(records),close(){closed=true;records=[];}});
}
