// Bounded individual association archive for verified own bodily outcomes.
// Recent exact receipt chains remain separate from compact older summaries.
// Archive is not an origin/custody/ingestion proof or decision authority.
import {createBodyChainMemory,BODY_CHAIN_RULES} from './body-chain-memory.mjs';
export const BODY_CHAIN_ARCHIVE_RULES=Object.freeze({recentLimit:BODY_CHAIN_RULES.limit,archiveLimit:128,minDistinct:BODY_CHAIN_RULES.minimumDistinctSources});
const R=BODY_CHAIN_ARCHIVE_RULES,needs=['hunger','thirst','energy'],adverse=r=>r.pain!=='none'||r.effect==='discomfort',key=r=>JSON.stringify([r.scene,r.sourceTarget,r.sourceCue,r.firstMotor,r.outputCue,r.secondMotor,r.effect,r.hunger,r.thirst,r.energy,r.pain]),pack=r=>[r.scene,r.sourceTarget,r.sourceCue,r.firstMotor,r.outputCue,r.secondMotor,r.recognitionEvent,r.recognizedAt,r.effect,r.hunger,r.thirst,r.energy,r.pain],unpack=([scene,sourceTarget,sourceCue,firstMotor,outputCue,secondMotor,recognitionEvent,recognizedAt,effect,hunger,thirst,energy,pain])=>({scene,sourceTarget,sourceCue,firstMotor,outputCue,secondMotor,recognitionEvent,recognizedAt,effect,hunger,thirst,energy,pain}),dedupe=rs=>[...new Map(rs.map(r=>[r.sourceTarget,r])).values()];
export function createConsolidatingBodyChain(actor,session,epoch,attest){
 const recent=createBodyChainMemory(actor,session,epoch,attest),archive=new Map();let evictions=0,overwrites=0,dropped=0,droppedAdverse=0,closed=false;
 function receive(evidence){
  if(closed)return null;const before=recent.inspect(),r=recent.receive(evidence);if(!r)return null;
  // A newer record with the same source AND effect signature supersedes a
  // duplicate. A negative/harmful observation is not overwritten by merely
  // observing a later positive result, or vice versa.
  if(archive.delete(key(r)))overwrites++;
  if(before.length===R.recentLimit){const e=before[0],k=key(e);if(!recent.inspect().some(x=>key(x)===k)){
   if(archive.delete(k))overwrites++;archive.set(k,pack(e));evictions++;
   if(archive.size>R.archiveLimit){
    // Preserve adverse evidence over benign summaries where possible. If
    // bounded memory eventually loses harm evidence, disclose incompleteness
    // and withhold all archive-based positive confidence.
    const drop=[...archive].find(([,z])=>!adverse(unpack(z)))??archive.entries().next().value;
    if(adverse(unpack(drop[1])))droppedAdverse++;archive.delete(drop[0]);dropped++;
   }
  }}return r;
 }
 function expect(q){
  if(closed)return null;const baseline=recent.expect(q);if(!baseline)return null;
  const old=[...archive.values()].map(unpack),combined=[...old,...recent.inspect()].filter(r=>r.scene===q.scene&&r.sourceCue===q.sourceCue&&r.firstMotor===q.firstMotor&&r.sourceTarget!==q.sourceTarget&&r.recognizedAt<q.at).sort((a,b)=>a.recognitionEvent-b.recognitionEvent),groups=new Map(),paths=[];
  for(const r of combined){const k=JSON.stringify([r.outputCue,r.secondMotor]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
  for(const [k,rs] of groups){const [outputCue,secondMotor]=JSON.parse(k),effects={};for(const need of needs){
   const supports=dedupe(rs.filter(r=>r[need]==='easing'&&!adverse(r))),harms=dedupe(rs.filter(adverse));
   const slim=r=>({sourceTarget:r.sourceTarget,recognitionEvent:r.recognitionEvent,recognizedAt:r.recognizedAt});
   effects[need]={reason:harms.length?'observed-adverse':droppedAdverse?'archive-safety-unknown':supports.length>=R.minDistinct?'conditional-relief':'insufficient-evidence',
    supports:supports.map(slim),harms:harms.map(slim),archivedSupports:supports.filter(r=>old.some(x=>x.recognitionEvent===r.recognitionEvent)).map(slim),archivedHarms:harms.filter(r=>old.some(x=>x.recognitionEvent===r.recognitionEvent)).map(slim)};
  }paths.push({outputCue,secondMotor,effects});}
  return {baseline,consolidated:{paths,guaranteed:false,adverseEvidenceLost:droppedAdverse>0},authority:false};
 }
 return Object.freeze({receive,expect,inspect:recent.inspect,inspectArchive:()=>structuredClone([...archive.values()]),stats:()=>({recent:recent.inspect().length,archived:archive.size,evictions,overwrites,dropped,droppedAdverse}),close(){closed=true;recent.close();archive.clear();}});
}
