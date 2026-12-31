// Native host adapter, research-only. Collect exact own recognized feedback
// when it occurs; the independent portable memory outlives ring-buffer rows.
import {createBodyChainMemory} from './body-chain-memory.mjs';
import {projectBodyChains} from './native-body-chain-port.mjs';
import {cue} from './peer-cue.mjs';
export const LIVE_BODY_RULES=Object.freeze({captureLimit:1600,contactLimit:128});
export function createLiveBodyChainCollector(actor,session,epoch){
 let rows=[],contacts=[],lastRecognition=0,permit=null,closed=false;
 const memory=createBodyChainMemory(actor,session,epoch,(a,id)=>a===actor&&permit?.recognitionEvent===id?permit:null);
 const stats={capturePeak:0,contactPeak:0,memoryPeak:0,recognitions:0,accepted:0,unqualified:0,projectionFailures:0};
 const tokenOk=t=>t?.actor===actor&&t.session===session&&t.epoch===epoch;
 function capture(item){
  if(closed||item?.actorId!==actor||!tokenOk(item.row?.token))return false;
  rows.push(structuredClone(item));if(rows.length>LIVE_BODY_RULES.captureLimit)rows.shift();stats.capturePeak=Math.max(stats.capturePeak,rows.length);return true;
 }
 function contact(c){
  if(closed||c?.actorId!==actor||!tokenOk(c.completion?.token))return false;
  contacts.push(structuredClone(c));if(contacts.length>LIVE_BODY_RULES.contactLimit)contacts.shift();stats.contactPeak=Math.max(stats.contactPeak,contacts.length);return true;
 }
 function observe(n){
  if(closed||n?.id!==actor||n.epoch!==epoch||!Number.isFinite(n.elapsed)||!Array.isArray(n.discovery?.effects)||!Array.isArray(n.memory?.experience))return [];
  const ids=[...new Set(n.discovery.effects.filter(e=>Number.isSafeInteger(e.proofEventId)&&e.proofEventId>lastRecognition&&e.at<=n.elapsed).map(e=>e.proofEventId))].sort((a,b)=>a-b);
  if(!ids.length)return [];
  lastRecognition=ids.at(-1);stats.recognitions+=ids.length;
  const projection=projectBodyChains({id:actor,epoch,elapsed:n.elapsed,discovery:n.discovery,experience:n.memory.experience},contacts,rows);
  if(!projection.ok){stats.projectionFailures++;stats.unqualified+=ids.length;return [];}
  const admitted=[];
  for(const id of ids){
   const r=projection.records.find(r=>r.recognitionEvent===id&&r.session===session&&r.epoch===epoch&&r.recognizedAt<=n.elapsed);
   if(!r){stats.unqualified++;continue;}
   permit=r;
   try{const rec=memory.receive(id);if(rec){admitted.push(rec);stats.accepted++;}else stats.unqualified++;}
   finally{permit=null;}
  }
  stats.memoryPeak=Math.max(stats.memoryPeak,memory.inspect().length);return admitted;
 }
 function expect(view,request){
  if(closed||view?.actor!==actor||view.epoch!==epoch||!['pull','grasp'].includes(request?.type))return null;
  const object=view.objects?.filter(o=>o.id===request.targetId&&o.scene===view.scene);
  if(object?.length!==1||!cue(object[0]))return null;
  return memory.expect({actor,session,epoch,scene:view.scene,sourceTarget:request.targetId,sourceCue:cue(object[0]),firstMotor:request.type,at:view.elapsed});
 }
 return Object.freeze({capture,contact,observe,expect,inspect:memory.inspect,stats:()=>({...stats,records:memory.inspect().length,lastRecognition}),close(){closed=true;memory.close();rows=[];contacts=[];permit=null;}});
}
