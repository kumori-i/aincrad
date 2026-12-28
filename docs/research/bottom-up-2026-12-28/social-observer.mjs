import {createMotionMemory} from './motion-memory.mjs';
import {ownMotionProof} from './own-motion-proof.mjs';
import {extractSegments} from './motion-segments.mjs';
import {observedChange} from './peer-cue.mjs';
import {carriedChange} from './carried-presentation.mjs';
export function createSocialObserver(actor){
 let scope=null,memory=null,frames=[],cues=[],lastOwnEnd=-Infinity;
 function step(frame,ownContacts,ownActive){
  if(frame.actor!==actor||ownContacts.some(c=>c.actorId!==actor)||ownActive.some(c=>c.actorId!==actor))throw Error('foreign observation/receipt');
  if(!scope||frame.epoch!==scope.epoch||frame.scene!==scope.scene){
   memory?.close();scope={actor,epoch:frame.epoch,scene:frame.scene};memory=createMotionMemory(actor,frame.epoch,frame.scene);frames=[];cues=[];lastOwnEnd=-Infinity;
  }
  if(frames.length&&frame.t<=frames.at(-1).t)throw Error('non-monotonic observation');
  frames.push(structuredClone(frame));if(frames.length>128)frames.shift();
  const own=extractSegments(frames,'ownMotor').segments.filter(s=>s.end>lastOwnEnd);
  for(const seg of own){lastOwnEnd=seg.end;const pairs=ownContacts.map(c=>ownMotionProof(seg,c)).filter(Boolean);if(pairs.length===1)memory.remember(seg,pairs[0]);}
  if(frames.length<2)return null;
  const a=frames.at(-2),b=frames.at(-1);
  const overlap=ownContacts.filter(c=>c.t<=b.t&&c.endTick>a.t).map(c=>c.request.targetId).concat(ownActive.filter(c=>c.t<=b.t).map(c=>c.request.targetId));
  const q=observedChange(a,b,overlap),body=carriedChange(q,a,b);
  if(body.reason!=='observed-source-and-new-carried-body')return null;
  const seg=extractSegments(frames,'peerMotor').segments.find(s=>s.end===b.t&&s.peer===q.peer);
  const prediction=seg?memory.recognize(seg):{label:null,reason:'no-complete-peer-motion'};
  const result={q,body,prediction,segment:seg??null};cues.push(structuredClone(result));if(cues.length>16)cues.shift();return result;
 }
 function recent(t){return structuredClone(cues.filter(c=>c.q.t<t&&t-c.q.t<=720));}
 return Object.freeze({step,recent,own:()=>memory?.inspect()??[]});
}
