// Genome candidate: remember a reversible change in one's own sensed ambient
// conditions near a previously visible stationary feature. A roof, food,
// "safe place", or physical mechanism is never assigned a semantic value.
// Untimed body comfort is not a causal receipt. This is a perception memory,
// not action authority or a claim of warmth-seeking behavior.
const R=Object.freeze({maxGap:.35,episodeSeconds:12,limit:64});
const point=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),appearance=o=>o?.appearance&&['shape','texture','color'].every(k=>typeof o.appearance[k]==='string')?[o.appearance.shape,o.appearance.texture,o.appearance.color]:null;
const cond=f=>f?.ambient&&['warmth','wind','precipitation'].every(k=>typeof f.ambient[k]==='string')?[f.ambient.warmth,f.ambient.wind,f.ambient.precipitation]:null;
const context=f=>f?.ambient&&['weather','timeOfDay'].every(k=>typeof f.ambient[k]==='string')?[f.ambient.weather,f.ambient.timeOfDay]:null;
export function createOwnLocalTransition(scope,{nearRadius=40,visionRadius=400}={}){
 if(!scope||typeof scope.actor!=='string'||typeof scope.session!=='string'||!Number.isSafeInteger(scope.epoch)||typeof scope.scene!=='string'||!Number.isFinite(nearRadius)||nearRadius<=0||!Number.isFinite(visionRadius)||visionRadius<nearRadius)throw TypeError('own transition scope');
 const own={...scope};let previous=null,pending=null,records=[],last=-1,closed=false;
 function receive(frame){
  if(closed||!frame||['actor','session','epoch','scene'].some(k=>frame[k]!==own[k])||!Number.isFinite(frame.at)||frame.at<=last||!point(frame.position)||!Array.isArray(frame.cues)||frame.awake!==true||!cond(frame)||!context(frame))return null;
  last=frame.at;
  const f=structuredClone(frame),valid=f.cues.every(c=>typeof c.id==='string'&&c.motion==='still'&&point(c.position)&&appearance(c)&&dist(f.position,c.position)<=visionRadius+1e-8);
  if(!valid||new Set(f.cues.map(c=>c.id)).size!==f.cues.length){previous=null;pending=null;return null;}
  if(previous&&f.at-previous.at>R.maxGap+1e-8){previous=null;pending=null;}
  const nearest=f.cues.filter(c=>dist(f.position,c.position)<=nearRadius);
  let result=null;
  if(pending){
   if(f.at-pending.before.at>R.episodeSeconds||!same(context(f),pending.context)){pending=null;}
   else{
    const c=f.cues.find(c=>c.id===pending.cue.id&&same(appearance(c),appearance(pending.cue))&&same(c.position,pending.cue.position));
    if(!c||nearest.length>1){pending=null;}
    else if(dist(f.position,c.position)<=nearRadius){
     if(!same(cond(f),cond(pending.before))&&dist(f.position,pending.before.position)>1&&!pending.inside)pending.inside=f;
    }else{
     if(pending.inside&&same(cond(f),cond(pending.before))&&dist(f.position,pending.inside.position)>1){
      const p=pending;
      const record={...own,at:f.at,cue:{id:c.id,appearance:appearance(c)},context:p.context,before:{at:p.before.at,position:p.before.position,ambient:cond(p.before)},inside:{at:p.inside.at,position:p.inside.position,ambient:cond(p.inside)},after:{at:f.at,position:f.position,ambient:cond(f)}};
      records.push(record);if(records.length>R.limit)records.shift();result=structuredClone(record);
     }
     pending=null;
    }
   }
  }
  if(!pending&&!result&&previous&&nearest.length===1){
   const c=nearest[0],prior=previous.cues.find(x=>x.id===c.id&&same(appearance(x),appearance(c))&&same(x.position,c.position));
   if(prior&&dist(previous.position,prior.position)>nearRadius&&same(context(previous),context(f))){
    pending={before:previous,cue:c,context:context(f),inside:!same(cond(f),cond(previous))&&dist(f.position,previous.position)>1?f:null};
   }
  }
  previous=f;return result;
 }
 function recall(query){
  if(closed||!query||['actor','session','epoch','scene'].some(k=>query[k]!==own[k])||!Number.isFinite(query.at)||!Array.isArray(query.appearance)||!Array.isArray(query.context)||!Array.isArray(query.ambient))return null;
  const candidates=records.filter(r=>r.at<query.at&&same(r.cue.appearance,query.appearance)&&same(r.context,query.context)&&same(r.before.ambient,query.ambient));
  if(!candidates.length)return null;
  // Contradictory observed transitions produce abstention, not certainty.
  if(new Set(candidates.map(r=>JSON.stringify(r.inside.ambient))).size!==1)return null;
  return {expected:structuredClone(candidates[0].inside.ambient),support:candidates.length,distinctFeatures:new Set(candidates.map(r=>r.cue.id)).size,authority:false};
 }
 return Object.freeze({receive,recall,inspect:()=>structuredClone(records),close(){closed=true;previous=null;pending=null;records=[];}});
}
