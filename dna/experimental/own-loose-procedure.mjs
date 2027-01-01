// Research-only individual procedural ancestry linking paid physical
// state transitions and actual later bodily evidence, not action templates.
export const LOOSE_PROCEDURE_RULES=Object.freeze({limit:64});
const keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<512;
const pos=x=>Number.isSafeInteger(x)&&x>0,time=x=>Number.isFinite(x)&&x>=0,paid=x=>Number.isFinite(x)&&x>0,same=(s,r)=>r&&keys.every(k=>s[k]===r[k]);
export function createOwnLooseProcedureMemory(scope,attest){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||typeof attest!=='function')throw Error('invalid procedure scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));let rows=[],lastEvent=0,lastAt=-Infinity,closed=false;
 function receive(evidence){
  if(closed)return null;const v=attest(s.actor,evidence),o=v?.origin,g=v?.custody,p=v?.sample,f=v?.feedback;
  if(!same(s,o)||!same(s,g)||!same(s,p)||!same(s,f)||v.provenance!=='own-visible-loose-origin-endpoints'||v.uninterrupted!==false||
     !['source','sourceCue','motor','output','outputCue'].every(k=>str(o[k]))||o.source===o.output||o.outputState!=='loose'||g.outputState!=='held'||
     g.target!==o.output||g.cue!==o.outputCue||p.target!==o.output||!str(g.motor)||!str(p.motor)||!str(p.ingestion)||
     ![o.event,g.event,p.event,f.recognitionEvent].every(pos)||!(o.event<g.event&&g.event<p.event&&p.event<f.recognitionEvent&&f.recognitionEvent>lastEvent)||
     ![o.started,o.at,g.started,g.at,p.started,p.at,f.sampledAt,f.recognizedAt].every(time)||
     !(o.started<o.at&&o.at<g.started&&g.started<g.at&&g.at<p.started&&p.started<p.at&&p.at===f.sampledAt&&p.at<f.recognizedAt&&f.recognizedAt>=lastAt)||
     ![o.paid,g.paid,p.paid].every(paid)||o.paid>o.at-o.started+1e-8||g.paid>g.at-g.started+1e-8||p.paid>p.at-p.started+1e-8||
     f.sourceTarget!==o.output||f.outputTarget!==o.output||f.sourceCue!==o.outputCue||f.outputCue!==o.outputCue||f.firstEvent!==g.event||f.secondEvent!==p.event||f.firstMotor!==g.motor||f.secondMotor!==p.motor||f.ingestionId!==p.ingestion||!str(f.effect))return null;
  const row={...s,origin:structuredClone(o),custody:structuredClone(g),sample:structuredClone(p),feedback:structuredClone(f),steps:[o.motor,g.motor,p.motor],uninterrupted:false,provenance:v.provenance};
  rows.push(row);if(rows.length>LOOSE_PROCEDURE_RULES.limit)rows.shift();lastEvent=f.recognitionEvent;lastAt=f.recognizedAt;return structuredClone(row);
 }
 function available(q){if(closed||!same(s,q)||!time(q.at)||!str(q.sourceCue)||!str(q.sourceTarget)||!str(q.motor))return [];
  return structuredClone(rows.filter(r=>r.feedback.recognizedAt<q.at&&r.origin.source!==q.sourceTarget&&r.origin.sourceCue===q.sourceCue&&r.origin.motor===q.motor));
 }
 return Object.freeze({receive,available,inspect:()=>structuredClone(rows),stats:()=>({records:rows.length,lastEvent}),close(){closed=true;rows=[];}});
}
