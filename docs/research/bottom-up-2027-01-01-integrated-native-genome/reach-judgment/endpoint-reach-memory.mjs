// Bounded private learned endpoint availability, separate from motor success.
const keys=['actor','session','epoch','scene'];
const text=x=>typeof x==='string'&&x.length>0;
const scopeOk=s=>s&&['actor','session','scene'].every(k=>text(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0;
const same=(s,r)=>r&&keys.every(k=>r[k]===s[k]);
const context=(r,q)=>r.motor===q.motor&&r.motion===q.motion&&r.margin===q.margin;
const valid=r=>r&&text(r.target)&&text(r.motor)&&['still','moving'].includes(r.motion)&&['inner','outer'].includes(r.margin)&&Number.isSafeInteger(r.sequence)&&r.sequence>0&&Number.isFinite(r.at)&&r.at>=0;
export function createEndpointReachMemory(scope,attest){
 if(!scopeOk(scope)||typeof attest!=='function')throw TypeError('private endpoint reach scope required');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));
 let records=[],lastSequence=0,lastAt=-Infinity,evictions=0,closed=false;
 function receive(evidence){
  if(closed)return null;
  const r=attest(s.actor,evidence);
  if(!same(s,r)||!valid(r)||!['within','outside'].includes(r.endpoint)||r.sequence<=lastSequence||r.at<lastAt)return null;
  const v={...s,target:r.target,motor:r.motor,motion:r.motion,margin:r.margin,sequence:r.sequence,at:r.at,endpoint:r.endpoint};
  lastSequence=v.sequence;lastAt=v.at;
  records=records.filter(x=>!(x.target===v.target&&context(x,v)));records.push(v);
  if(records.length>128){records.shift();evictions++;}
  return structuredClone(v);
 }
 function predict(q){
  if(closed||!same(s,q)||!valid(q)||q.sequence<=lastSequence||q.at<lastAt)return null;
  const evidence=records.filter(r=>r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence);
  const latest=xs=>[...new Map(xs.map(x=>[x.target,x])).values()];
  const counts=xs=>{const z=latest(xs);return {outside:z.filter(r=>r.endpoint==='outside').length,within:z.filter(r=>r.endpoint==='within').length};};
  const global=counts(evidence),motion=counts(evidence.filter(r=>r.motion===q.motion)),local=counts(evidence.filter(r=>context(r,q)));
  const smooth=(p,c)=>(4*p+c.outside)/(4+c.outside+c.within);
  const general=smooth(.5,global),motionP=smooth(general,motion),contextP=smooth(motionP,local);
  return {uniform:.5,general,motion:motionP,context:contextP,counts:{global,motion,local},defer:local.outside>=2&&local.within===0};
 }
 return Object.freeze({receive,predict,inspect:()=>structuredClone(records),stats:()=>({records:records.length,evictions,lastSequence}),close(){closed=true;records=[];}});
}
