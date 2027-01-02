// Experimental portable private learning mechanism. Host provides
// observable numeric geometry; its trusted receipt port attests own
// paid experience. Peer action labels never enter observation or training.
import {features,predict} from './gesture-metric.mjs';
export const HELD_GESTURE_MEMORY_RULES=Object.freeze({resampledPoints:8,minimumFrames:4,maxFrames:240,ownLimit:64,minimumDistinctTargets:2,maxDistance:2.5,minSeparation:1,frameTicks:15});
const R=HELD_GESTURE_MEMORY_RULES,keys=['actor','session','epoch','scene'],same=(a,b)=>a&&b&&keys.every(k=>a[k]===b[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,int=x=>Number.isSafeInteger(x)&&x>=0,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const no=reason=>({ok:false,reason});
const valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&int(s.epoch);
function vector(frames,target,start,end){
 if(!Array.isArray(frames)||frames.length<R.minimumFrames||frames.length>R.maxFrames||!str(target)||!int(start)||!int(end)||start>=end||frames[0]?.t!==start||frames.at(-1)?.t!==end)return null;
 const v=[];
 for(const [i,x] of frames.entries()){
  if(!int(x?.t)||(i&&x.t-frames[i-1].t!==R.frameTicks)||x.item?.id!==target||x.visibility!=='handling'||!point(x.geometry?.body)||!point(x.item.position)||Math.hypot(x.item.position.x-x.geometry.body.x,x.item.position.y-x.geometry.body.y)>24+1e-8)return null;
  v.push(x);
 }
 return features(v);
}
export function createPrivateHeldGestureMemory(scope,{attest}={}){
 if(!valid(scope)||typeof attest!=='function')throw TypeError('valid individual scene and trusted own receipt port required');
 let closed=false,records=[],lastEvent=0,lastEnd=-1;const snapshots=new WeakMap();
 function remember(frames,receipt){
  if(closed)return no('closed');
  const own=attest(scope,receipt);
  if(!same(scope,own)||!int(own.event)||own.event<=lastEvent||!int(own.start)||!int(own.end)||!(own.start<own.end&&own.start>=lastEnd)||!Number.isFinite(own.paid)||own.paid<=0||!str(own.motor)||!str(own.target))return no('not-new-own-paid-receipt');
  if(!Array.isArray(frames)||!frames.length||frames[0]?.t<=own.start||frames.at(-1)?.t>=own.end||frames[0]?.t-own.start>R.frameTicks||own.end-frames.at(-1)?.t>R.frameTicks)return no('incomplete-own-observation');
  const x=vector(frames,own.target,frames[0].t,frames.at(-1).t);if(!x)return no('incomplete-own-observation');
  const record={...scope,start:own.start,end:own.end,event:own.event,motor:own.motor,target:own.target,paid:own.paid,x};
  records.push(record);if(records.length>R.ownLimit)records.shift();lastEvent=own.event;lastEnd=own.end;return {ok:true,record:structuredClone(record)};
 }
 function beginPeer(o){
  if(closed||!same(scope,o)||!str(o.peer)||o.peer===scope.actor||!str(o.target)||!int(o.start)||!o.before||o.before.t!==o.start-R.frameTicks||o.before.peer!==o.peer||o.before.visibility==='handling')return null;
  const token=Object.freeze({});snapshots.set(token,{peer:o.peer,target:o.target,start:o.start,earlier:structuredClone(records.filter(r=>r.end<o.start).slice(-R.ownLimit))});return token;
 }
 function finishPeer(token,o){
  if(closed||!token||!snapshots.has(token))return no('unknown-or-closed-observation');
  const p=snapshots.get(token);snapshots.delete(token);
  if(!same(scope,o)||o.peer!==p.peer||o.target!==p.target||!int(o.end)||!o.after||o.after.t!==o.end+R.frameTicks||o.after.peer!==p.peer||o.after.visibility==='handling')return no('scope-or-unseen-boundary');
  const x=vector(o.frames,p.target,p.start,o.end);if(!x)return no('incomplete-peer-observation');
  return {ok:true,peer:p.peer,target:p.target,start:p.start,end:o.end,ownEarlier:p.earlier.length,prediction:predict(p.earlier,x),authority:false};
 }
 return Object.freeze({remember,beginPeer,finishPeer,inspect:()=>structuredClone(records),close(){closed=true;records=[];}});
}
