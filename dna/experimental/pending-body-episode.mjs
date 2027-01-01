// Preserve only a host-certified individual acquisition/sample capsule until
// later own body feedback actually arrives. Host proof is opaque to DNA.
export const PENDING_BODY_RULES=Object.freeze({limit:64,maxEffectsPerEpisode:16,maxProofBytes:32768});
const keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0,positive=x=>Number.isSafeInteger(x)&&x>0,time=x=>Number.isFinite(x)&&x>=0,same=(s,r)=>r&&keys.every(k=>s[k]===r[k]);
export function createPendingBodyEpisodeMemory(scope,attestSample,attestFeedback,settings={}){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||typeof attestSample!=='function'||typeof attestFeedback!=='function')throw new TypeError('invalid pending episode ports');
 const {limit,maxEffectsPerEpisode,maxProofBytes}={...PENDING_BODY_RULES,...settings};
 if(!Number.isSafeInteger(limit)||limit<1||limit>1024||!Number.isSafeInteger(maxEffectsPerEpisode)||maxEffectsPerEpisode<1||maxEffectsPerEpisode>256||!Number.isSafeInteger(maxProofBytes)||maxProofBytes<1)throw new TypeError('invalid episode bounds');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));let pending=new Map(),lastSample=0,lastSampleAt=-Infinity,lastRecognition=0,lastRecognitionAt=-Infinity,closed=false;
 const stats={registered:0,recognized:0,evicted:0,peak:0,peakBytes:0};
 function register(evidence){
  if(closed)return null;const v=attestSample(s.actor,evidence),r=v?.record;
  if(!same(s,r)||!['sourceTarget','sourceCue','firstMotor','outputTarget','outputCue','secondMotor','ingestionId'].every(k=>str(r[k]))||!positive(r.firstEvent)||!positive(r.secondEvent)||!(r.firstEvent<r.secondEvent&&r.secondEvent>lastSample)||!time(r.acquiredAt)||!time(r.sampledAt)||!(r.acquiredAt<r.sampledAt&&r.sampledAt>=lastSampleAt)||pending.has(r.ingestionId)||v.proof===undefined)return null;
  let proofSize;try{proofSize=new TextEncoder().encode(JSON.stringify(v.proof)).length;}catch{return null;}if(proofSize>maxProofBytes)return null;
  const record=Object.fromEntries([...keys,'sourceTarget','sourceCue','firstMotor','firstEvent','acquiredAt','outputTarget','outputCue','secondMotor','secondEvent','sampledAt','ingestionId'].map(k=>[k,structuredClone(r[k])]));
  pending.set(record.ingestionId,{record,proof:structuredClone(v.proof),seen:new Set()});if(pending.size>limit){pending.delete(pending.keys().next().value);stats.evicted++;}
  lastSample=record.secondEvent;lastSampleAt=record.sampledAt;stats.registered++;stats.peak=Math.max(stats.peak,pending.size);stats.peakBytes=Math.max(stats.peakBytes,new TextEncoder().encode(JSON.stringify([...pending.values()].map(x=>({...x,seen:[...x.seen]})))).length);return structuredClone(record);
 }
 function feedback(evidence){
  if(closed||!str(evidence?.ingestionId))return null;
  const p=pending.get(evidence.ingestionId);if(!p)return null;
  const f=attestFeedback(s.actor,evidence,structuredClone(p.record),structuredClone(p.proof));if(!same(s,f)||f.ingestionId!==p.record.ingestionId||f.secondEvent!==p.record.secondEvent||f.outputTarget!==p.record.outputTarget||!str(f.feedbackId)||!positive(f.recognitionEvent)||!(f.recognitionEvent>p.record.secondEvent&&f.recognitionEvent>lastRecognition)||!time(f.recognizedAt)||!(f.recognizedAt>p.record.sampledAt&&f.recognizedAt>=lastRecognitionAt)||!str(f.effect)||!['hunger','thirst','energy','pain'].every(k=>str(f[k]))||p.seen.has(f.effect)||p.seen.size>=maxEffectsPerEpisode)return null;
  p.seen.add(f.effect);lastRecognition=f.recognitionEvent;lastRecognitionAt=f.recognizedAt;stats.recognized++;
  return {...structuredClone(p.record),...Object.fromEntries(['feedbackId','recognitionEvent','recognizedAt','effect','hunger','thirst','energy','pain'].map(k=>[k,structuredClone(f[k])]))};
 }
 return Object.freeze({register,feedback,stats:()=>({...stats,pending:pending.size}),close(){closed=true;pending.clear();}});
}
