// Individual tentative memory of observable peer state changes. This is not
// part of the firsthand outcome predictor. Only local sensory frames arrive.
import {visibleCustodyTransition} from './visible-custody-transition.mjs';
export const PEER_CUSTODY_RULES=Object.freeze({limit:16,ttlTicks:3600});
export function createPeerCustodyMemory(actor){
 if(typeof actor!=='string'||!actor)throw new TypeError('actor required');
 let scope=null,previous=null,last=-1,records=[],closed=false;
 function step(frame,ownOverlaps=[]){
  if(closed||frame?.actor!==actor||!Number.isSafeInteger(frame.epoch)||typeof frame.scene!=='string'||!Number.isSafeInteger(frame.t)||frame.t<=last||!Array.isArray(ownOverlaps))return {reason:'wrong-scope-or-time'};
  const same=scope&&scope.epoch===frame.epoch&&scope.scene===frame.scene;
  if(!same){scope={actor,epoch:frame.epoch,scene:frame.scene};records=[];previous=null;}
  last=frame.t;records=records.filter(r=>last-r.t<=PEER_CUSTODY_RULES.ttlTicks);
  const h=previous?visibleCustodyTransition(previous,frame,ownOverlaps):{reason:'first-frame'};
  previous=structuredClone(frame);
  if(h.reason==='visible-custody-transition'){
   records.push(structuredClone(h));if(records.length>PEER_CUSTODY_RULES.limit)records.shift();
  }
  return structuredClone(h);
 }
 function available(view,t){
  if(closed||!scope||view?.actor!==actor||view.epoch!==scope.epoch||view.scene!==scope.scene||!Number.isSafeInteger(t)||t<last)return [];
  return structuredClone(records.filter(r=>r.t<t&&t-r.t<=PEER_CUSTODY_RULES.ttlTicks));
 }
 return Object.freeze({step,available,inspect:()=>structuredClone(records),close(){closed=true;previous=null;records=[];}});
}
