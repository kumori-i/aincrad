import {readGeometry,distance} from './motion-memory.mjs';
const MAX=.20,MARGIN=.05,LIMIT=64,TTL=3600;
export function reconsider(segment,ownRecords,now){
 if(!Number.isSafeInteger(now)||now<=segment?.end||now-segment.end>TTL||segment.observer===segment.peer)return {reason:'scope-or-expiry',label:null};
 const vector=readGeometry(segment.samples);if(!vector)return {reason:'missing-complete-geometry',label:null};
 const records=ownRecords.filter(x=>x.observer===segment.observer&&x.epoch===segment.epoch&&x.scene===segment.scene&&x.end<now).sort((a,b)=>a.end-b.end).slice(-LIMIT);
 const nearest=new Map();
 for(const r of records){if(!Array.isArray(r.vector)||r.vector.length!==vector.length||!r.vector.every(Number.isFinite))continue;const d=distance(vector,r.vector),old=nearest.get(r.label);if(!old||d<old.distance)nearest.set(r.label,{label:r.label,event:r.event,end:r.end,distance:d});}
 const labels=[...nearest.values()].sort((a,b)=>a.distance-b.distance||a.label.localeCompare(b.label));
 if(labels.length<2)return {reason:'insufficient-own-classes',label:null,classes:labels.length};
 const [a,b]=labels,margin=b.distance-a.distance;
 if(a.distance>MAX)return {reason:'too-dissimilar',label:null,distance:a.distance,margin};
 if(margin<MARGIN)return {reason:'ambiguous',label:null,distance:a.distance,margin};
 return {reason:'deferred-own-motion-match',label:a.label,distance:a.distance,margin,ownEvent:a.event,ownEnd:a.end,observedEnd:segment.end,formedAt:now,provenance:'retrospective-observation-not-firsthand'};
}
