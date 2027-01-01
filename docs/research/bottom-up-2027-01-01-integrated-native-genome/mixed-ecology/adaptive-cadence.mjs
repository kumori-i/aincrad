export const CADENCE_RULES=Object.freeze({baseTicks:60,fastTicks:15,holdTicks:120,trackLimit:64});
const finite=Number.isFinite;
export function createAdaptiveCadence(scope,rules=CADENCE_RULES){
 const {baseTicks,fastTicks,holdTicks,trackLimit}=rules;
 if(!scope||typeof scope.actor!=='string'||!Number.isSafeInteger(scope.epoch)||typeof scope.scene!=='string'||![baseTicks,fastTicks,holdTicks,trackLimit].every(x=>Number.isSafeInteger(x)&&x>0)||fastTicks>baseTicks)throw Error('Invalid cadence contract');
 let next=null,until=-1,last=-1,previous=new Map(),sampled=0,fast=0,closed=false;
 const due=t=>!closed&&Number.isSafeInteger(t)&&t>=0&&t>last&&(next===null||t>=next);
 function observe(f){
  if(!f||f.actor!==scope.actor||f.epoch!==scope.epoch||f.scene!==scope.scene||!due(f.t)||!Array.isArray(f.objects))return null;
  const now=f.t,seen=new Map();let salient=false;
  for(const o of f.objects){
   if(seen.size>=trackLimit||typeof o.id!=='string'||typeof o.cue!=='string'||!finite(o.position?.x)||!finite(o.position?.y)||o.held)continue;
   const old=previous.get(o.id);if(o.motion==='moving'||old&&old.cue===o.cue&&(old.position.x!==o.position.x||old.position.y!==o.position.y))salient=true;
   seen.set(o.id,{cue:o.cue,position:{...o.position}});
  }
  if(salient)until=now+holdTicks;
  const isFast=now<until;sampled++;if(isFast)fast++;
  next=now+(isFast?fastTicks:baseTicks);last=now;previous=seen;return {salient,cadence:isFast?fastTicks:baseTicks,next};
 }
 return Object.freeze({due,observe,stats:()=>({sampled,fast,tracks:previous.size,next}),close(){closed=true;previous.clear();}});
}
