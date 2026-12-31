import {createRadialMemory,radialSegments,radialVector} from './radial-memory.mjs';
import {createPrefixMemory} from './prefix-memory.mjs';
import {prefixWindowsAny as prefixWindows} from './prefix-general.mjs';
import {ownMotionProof} from './own-motion-proof.mjs';
const motors=new Set(['grasp','pull','strike']),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const RADIAL_PORT_RULES=Object.freeze({frames:256,contacts:64});
export function createNativeGeneralPrefixPort(scope){
 if(!scope||typeof scope.actor!=='string'||typeof scope.session!=='string'||!Number.isSafeInteger(scope.epoch))throw new TypeError('invalid radial port scope');
 const s=Object.freeze({actor:scope.actor,session:scope.session,epoch:scope.epoch});
 let frames=[],contacts=[],scene=null,full=null,prefix=null,closed=false;
 const stats={frames:0,contactAccepted:0,ownCompleted:0,ownUnqualified:0,ownConstant:0,fullQueries:0,prefixQueries:0,scopeRejected:0};
 function bind(x){if(scene===x)return;full?.close();prefix?.close();scene=x;frames=[];contacts=[];full=createRadialMemory(s.actor,s.epoch,x);prefix=createPrefixMemory(s.actor,s.epoch,x);}
 function contact(c){
  if(closed||c?.actorId!==s.actor||c.begin?.token?.actor!==s.actor||c.begin.token.session!==s.session||c.begin.token.epoch!==s.epoch||typeof c.start?.scene!=='string'||!motors.has(c.request?.type)||!same(c.begin.token,c.completion?.token)){stats.scopeRejected++;return false;}
  bind(c.start.scene);contacts.push(structuredClone(c));if(contacts.length>RADIAL_PORT_RULES.contacts)contacts.shift();stats.contactAccepted++;return true;
 }
 function frame(f){
  if(closed||f?.actor!==s.actor||f.epoch!==s.epoch||typeof f.scene!=='string'||!Number.isSafeInteger(f.t)){stats.scopeRejected++;return null;}
  bind(f.scene);
  // Local proprioception and numeric sensory observations only; no object or
  // peer target, body labels, action phase, hidden contact truth, world state.
  const sense={t:f.t,actor:f.actor,epoch:f.epoch,scene:f.scene,awake:f.awake,peer:f.peer?.id?{id:f.peer.id}:null,ownMotor:f.ownMotor,peerMotor:f.peerMotor,ownLocalContact:f.ownLocalContact,peerLocalContact:f.peerLocalContact};
  frames.push(structuredClone(sense));if(frames.length>RADIAL_PORT_RULES.frames)frames.shift();stats.frames++;
  const learned=[],fullQueries=[],prefixQueries=[];
  for(const z of radialSegments(frames,'own').segments.filter(z=>z.end===f.t)){
   const cs=contacts.filter(c=>c.t>=z.begin&&c.t<z.first&&c.endTick>z.last&&c.endTick<=z.end);
   if(cs.length!==1){stats.ownUnqualified++;continue;}
   const proof=ownMotionProof(z,cs[0]);
   if(!proof){stats.ownUnqualified++;continue;}
   if(!radialVector(z.samples)){stats.ownConstant++;continue;}
   const a=full.remember(z,proof),b=prefix.remember(z,proof);
   if(!a.ok||!b)throw Error('radial scoped own memory disagreement');
   stats.ownCompleted++;learned.push({actor:s.actor,scene,t:f.t,event:proof.event,label:proof.command,source:z.source});
  }
  for(const z of radialSegments(frames,'peer').segments.filter(z=>z.end===f.t&&z.source==='local')){
   const all=full.recognize(z),directed=full.recognize(z,{directedOnly:true});stats.fullQueries++;
   fullQueries.push({actor:s.actor,peer:z.peer,scene,t:f.t,begin:z.begin,all,directed});
  }
  for(const z of prefixWindows(frames,'peer').windows.filter(z=>z.last===f.t)){
   const all=prefix.recognize(z),directed=prefix.recognize(z,{directedOnly:true});stats.prefixQueries++;
   prefixQueries.push({actor:s.actor,peer:z.peer,scene,t:f.t,begin:z.begin,observedFirst:z.first,all,directed});
  }
  return {learned,fullQueries,prefixQueries};
 }
 return Object.freeze({contact,frame,stats:()=>({...stats}),inspect:()=>({full:full?.inspect()??[],prefix:prefix?.inspect().map(r=>({label:r.label,event:r.event,end:r.end,source:r.source}))??[]}),close(){if(closed)return;closed=true;full?.close();prefix?.close();frames=[];contacts=[];}});
}
