// Read-only individual hypothesis from already attested own body receipts.
// No private material category, toxicity, reward, peer state or decisions.
const str=x=>typeof x==='string'&&x.length>0;
const valid=r=>r&&['actor','session','scene','sourceTarget','outputTarget','outputCue','ingestionId','feedbackId'].every(k=>str(r[k]))&&Number.isSafeInteger(r.epoch)&&Number.isFinite(r.sampledAt)&&Number.isFinite(r.recognizedAt)&&r.sampledAt<r.recognizedAt&&Number.isSafeInteger(r.secondEvent)&&Number.isSafeInteger(r.recognitionEvent)&&r.recognitionEvent>r.secondEvent&&['discomfort','sustained','water relief','no noticeable change'].includes(r.effect)&&['none','aching','hurting'].includes(r.pain);
export function expectOutputCue(q,records){
 if(!q||!['actor','session','scene','sourceTarget','outputTarget','outputCue'].every(k=>str(q[k]))||!Number.isSafeInteger(q.epoch)||!Number.isFinite(q.at)||!Array.isArray(records))return null;
 const candidates=records.filter(r=>valid(r)&&r.actor===q.actor&&r.session===q.session&&r.epoch===q.epoch&&r.scene===q.scene&&r.outputCue===q.outputCue&&r.sourceTarget!==q.sourceTarget&&r.outputTarget!==q.outputTarget&&r.recognizedAt<q.at);
 const groups=new Map(),seen=new Set();
 for(const r of candidates){
  if(seen.has(r.feedbackId))continue;seen.add(r.feedbackId);
  const k=r.sourceTarget,g=groups.get(k)??{source:k,ingestions:new Set(),harm:false,relief:false,events:[]};g.ingestions.add(r.ingestionId);g.harm||=r.effect==='discomfort'||r.pain!=='none';g.relief||=r.effect==='sustained'||r.effect==='water relief';g.events.push(r.recognitionEvent);groups.set(k,g);
 }
 const sources=[...groups.values()].map(g=>({...g,ingestions:[...g.ingestions]})),harm=sources.filter(g=>g.harm).length,relief=sources.filter(g=>g.relief).length,reliefOnly=sources.filter(g=>g.relief&&!g.harm).length;
 // Relief alone never excludes later pain. One source suggests inquiry, not a categorical rule.
 return {harmSources:harm,reliefSources:relief,reliefOnlySources:reliefOnly,status:harm>=2?(reliefOnly?'mixed-observed-consequences':'repeated-observed-concern'):harm===1?'tentative-observed-concern':relief?'observed-relief-only':'insufficient-experience',sources,guaranteed:false};
}
