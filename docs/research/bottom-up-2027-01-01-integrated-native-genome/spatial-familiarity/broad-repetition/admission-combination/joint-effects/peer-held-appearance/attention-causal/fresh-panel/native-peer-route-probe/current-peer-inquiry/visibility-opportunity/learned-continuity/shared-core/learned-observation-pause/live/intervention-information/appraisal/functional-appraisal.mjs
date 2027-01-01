// Four independent bounded internal signals, not a task reward or feeling.
const str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite;
export const APPRAISAL_RULES=Object.freeze({gain:.5,identityLimit:128,halfLives:Object.freeze({predictionSurprise:20,controlDiscrepancy:15,bodilyRelief:60,bodilyConcern:60})});
const channels=Object.keys(APPRAISAL_RULES.halfLives),blank=()=>Object.fromEntries(channels.map(k=>[k,0]));
const scopeOk=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0;
const same=(s,r)=>r&&['actor','session','scene','epoch'].every(k=>r[k]===s[k]);
export function createFunctionalAppraisal(scope,attest){
 if(!scopeOk(scope)||typeof attest!=='function')throw TypeError('Invalid trusted appraisal scope');
 const s=Object.freeze({...scope});let value=blank(),lastAt=null,seen=[],closed=false;
 const decay=at=>Object.fromEntries(channels.map(k=>[k,lastAt===null?0:value[k]*2**(-(at-lastAt)/APPRAISAL_RULES.halfLives[k])]));
 function inspect(at){if(closed||!finite(at)||lastAt!==null&&at<lastAt)return null;return decay(at);}
 function receive(evidence){
  if(closed)return null;
  const r=attest(s.actor,evidence);
  if(!same(s,r)||!str(r.identity)||!channels.includes(r.channel)||!finite(r.at)||r.at<0||lastAt!==null&&r.at<lastAt||!finite(r.strength)||r.strength<0||r.strength>1)return null;
  const key=JSON.stringify([r.channel,r.identity]);if(seen.includes(key))return null;
  const before=decay(r.at);value={...before,[r.channel]:before[r.channel]+(1-before[r.channel])*APPRAISAL_RULES.gain*r.strength};
  lastAt=r.at;seen.push(key);if(seen.length>APPRAISAL_RULES.identityLimit)seen.shift();
  return {channel:r.channel,identity:r.identity,at:r.at,before,after:{...value},strength:r.strength};
 }
 return Object.freeze({receive,inspect,stats:()=>({deduplicatedIdentities:seen.length,lastAt}),close(){closed=true;seen=[];value=blank();lastAt=null;}});
}
