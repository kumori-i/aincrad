// Private factual ancestry across a verified sampled-visible interruption.
// Host attests the actual origin, release, visible continuity, reacquisition,
// sample and body feedback. It is not an uninterrupted recipe or utility.
export const INTERRUPTED_LINEAGE_RULES=Object.freeze({limit:64});
const keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0,pos=x=>Number.isSafeInteger(x)&&x>0,time=x=>Number.isFinite(x)&&x>=0,same=(s,r)=>r&&keys.every(k=>s[k]===r[k]);
export function createInterruptedLineageMemory(scope,attest,{limit=64}={}){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||typeof attest!=='function'||!Number.isSafeInteger(limit)||limit<1||limit>1024)throw new TypeError('invalid private lineage scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));let rows=[],lastEvent=0,lastAt=-Infinity,closed=false;
 function receive(evidence){
  if(closed)return null;const v=attest(s.actor,evidence),o=v?.origin,r=v?.release,g=v?.regrasp,p=v?.sample,f=v?.feedback;
  if(!same(s,o)||!same(s,f)||!v||v.provenance!=='own-origin-with-sampled-visible-interruption'||v.uninterrupted!==false||!pos(v.samples)||!['source','sourceCue','motor','output','outputCue'].every(k=>str(o[k]))||o.source===o.output||!time(o.at)||![o.event,r?.event,g?.event,p?.event,f?.recognitionEvent].every(pos)||!(o.event<r.event&&r.event<g.event&&g.event<p.event&&p.event<f.recognitionEvent&&f.recognitionEvent>lastEvent)||![r.t,r.end,g.t,g.end,p.t,p.end].every(pos)||!(r.t<r.end&&r.end<=g.t&&g.t<g.end&&g.end<=p.t&&p.t<p.end)||![r.paid,g.paid,p.paid].every(x=>Number.isFinite(x)&&x>0)||!str(p.ingestion)||f.sourceTarget!==o.output||f.outputTarget!==o.output||f.sourceCue!==o.outputCue||f.outputCue!==o.outputCue||f.firstEvent!==g.event||f.secondEvent!==p.event||f.ingestionId!==p.ingestion||!time(f.sampledAt)||!time(f.recognizedAt)||!(o.at<f.sampledAt&&f.sampledAt<f.recognizedAt&&f.recognizedAt>=lastAt)||!str(f.effect))return null;
  const row={...s,origin:structuredClone(o),release:structuredClone(r),regrasp:structuredClone(g),sample:structuredClone(p),samples:v.samples,feedback:structuredClone(f),provenance:v.provenance,uninterrupted:false};
  rows.push(row);if(rows.length>limit)rows.shift();lastEvent=f.recognitionEvent;lastAt=f.recognizedAt;return structuredClone(row);
 }
 function available(q){if(closed||!same(s,q)||!time(q.at)||q.at<lastAt||!str(q.sourceCue)||!str(q.motor))return [];return structuredClone(rows.filter(r=>r.feedback.recognizedAt<q.at&&r.origin.sourceCue===q.sourceCue&&r.origin.motor===q.motor));}
 return Object.freeze({receive,available,inspect:()=>structuredClone(rows),stats:()=>({records:rows.length,lastEvent}),close(){closed=true;rows=[];}});
}
