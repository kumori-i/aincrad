// Opt-in observer of an individual's own attested forecast contradictions.
// No causal assignment, negative reward, emotion claim, or decision rank.
export const BODY_SURPRISE_RULES=Object.freeze({cadence:10,horizon:30,minMatched:5,probabilityThreshold:.15,maxEvents:64,maxMatched:256,maxDimensions:32});
const R=BODY_SURPRISE_RULES,str=x=>typeof x==='string'&&x.length>0&&x.length<128,bodyOk=b=>b&&typeof b==='object'&&!Array.isArray(b)&&Object.keys(b).length>0&&Object.keys(b).length<=R.maxDimensions&&Object.entries(b).every(([k,v])=>str(k)&&str(v)&&k!=='activity');
const same=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.entries(a).every(([k,v])=>Object.hasOwn(b,k)&&b[k]===v);
function validForecast(z,from){
 return z&&Array.isArray(z.states)&&Array.isArray(z.learned)&&z.states.length===z.learned.length&&z.states.length>=2&&z.states[0]===from&&z.states.at(-1)===null&&new Set(z.states).size===z.states.length&&z.states.slice(0,-1).every(str)&&z.learned.every(p=>Number.isFinite(p)&&p>=0&&p<=1)&&Math.abs(z.learned.reduce((s,p)=>s+p,0)-1)<1e-10&&Number.isSafeInteger(z.matchedCount)&&z.matchedCount>=0&&z.matchedCount<=R.maxMatched;
}
export function createOwnBodySurprise(actor,session,epoch,attest){
 if(!str(actor)||!str(session)||!Number.isSafeInteger(epoch)||epoch<0||typeof attest!=='function')throw Error('invalid body surprise scope');
 let previous=null,lastSeen=-Infinity,sequence=-1,events=[],closed=false;
 function observe(evidence){
  if(closed)return null;const q=attest(actor,evidence);
  if(!q||q.actor!==actor||q.session!==session||q.epoch!==epoch||!Number.isSafeInteger(q.sequence)||q.sequence<=sequence||!Number.isFinite(q.at)||q.at<0||q.at<=lastSeen||!['AWAKE','COLLAPSED','RECOVERING'].includes(q.lifecycle)||!bodyOk(q.body)||!Array.isArray(q.resolved)||q.resolved.length>1)return null;
  const receipt=q.resolved[0];
  if(receipt&&(!Number.isFinite(receipt.at)||receipt.at<0||!Number.isFinite(receipt.ended)||Math.abs(receipt.ended-q.at)>1e-8||Math.abs(receipt.at+R.horizon-q.at)>1e-8||!bodyOk(receipt.before)||!bodyOk(receipt.after)||!same(receipt.after,q.body)||Object.keys(receipt.before).length!==Object.keys(q.body).length||Object.keys(q.body).some(d=>!Object.hasOwn(receipt.before,d)||!validForecast(receipt.estimates?.[d],receipt.before[d]))))return null;
  sequence=q.sequence;lastSeen=q.at;
  if(q.lifecycle!=='AWAKE'){previous=null;return {reason:'inactive',events:[]};}
  if(previous&&Math.abs(q.at-previous.at-R.cadence)>1e-8)previous=null;
  const emitted=[];
  if(previous&&receipt)for(const [dimension,actual] of Object.entries(q.body)){
   const from=receipt.before[dimension],z=receipt.estimates[dimension];if(previous.body[dimension]!==from||actual===from)continue;
   const i=z.states.indexOf(actual),p=i<0?z.learned.at(-1):z.learned[i],type=i<0?'novel-body-value':z.matchedCount>=R.minMatched&&p<R.probabilityThreshold?'unexpected-known-transition':null;
   if(!type)continue;
   const event={actor,session,epoch,dimension,at:q.at,forecastAt:receipt.at,from,actual,type,probability:i<0?null:p,unknownProbability:i<0?p:null,strength:1-p,matchedCount:z.matchedCount,cause:'unknown'};
   emitted.push(event);events.push(structuredClone(event));if(events.length>R.maxEvents)events.shift();
  }
  previous={at:q.at,body:structuredClone(q.body)};
  return {reason:'observed',events:structuredClone(emitted)};
 }
 return Object.freeze({observe,inspect:()=>structuredClone(events),close(){closed=true;previous=null;events=[];}});
}
