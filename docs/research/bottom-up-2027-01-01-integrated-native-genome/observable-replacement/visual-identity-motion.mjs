// Private recognition that a continuously personally visible object has
// previously moved, even when currently still. No lifetime assignment to
// an unseen/disappeared object, species label or externally supplied class.
const keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,scopeOk=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,f)=>f&&keys.every(k=>f[k]===s[k]),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),cue=o=>o?.appearance&&['shape','color','texture'].every(k=>str(o.appearance[k]))?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
export const VISUAL_IDENTITY_MOTION_RULES=Object.freeze({frameStep:15,capacity:96});
const R=VISUAL_IDENTITY_MOTION_RULES;
export function createVisualIdentityMotionMemory(scope){
 if(!scopeOk(scope))throw new TypeError('invalid private visual motion scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));
 let current=new Map(),last=null,closed=false;const counts={};const note=k=>counts[k]=(counts[k]??0)+1;
 function invalidate(){current.clear();last=null;}
 function receive(f){
  if(closed||!match(s,f)||!Number.isSafeInteger(f.t)||f.t<0||!Number.isFinite(f.at)||f.at<0)return {reason:'scope-or-clock',authority:false,previous:[]};
  if(last&&f.t<=last.t)return {reason:'nonmonotone',authority:false,previous:[]};
  if(!f.awake||!Array.isArray(f.objects)||f.objects.length>=R.capacity||new Set(f.objects.map(o=>o.id)).size!==f.objects.length||f.objects.some(o=>!str(o.id)||o.scene!==s.scene||!cue(o)||!point(o.position)||!str(o.motion))){invalidate();note('invalidated-visibility');return {reason:'invalidated-visibility',authority:false,previous:[]};}
  const contiguous=last&&f.t-last.t===R.frameStep&&f.at>last.at;
  if(!contiguous){current.clear();note('new-visible-identity-interval');}
  const previous=structuredClone([...current.values()]),next=new Map();
  for(const o of f.objects){
   const k=cue(o),prior=current.get(o.id),continuing=prior?.cue===k&&prior.lastTick===f.t-R.frameStep;
   const z=continuing?structuredClone(prior):{...s,id:o.id,cue:k,firstTick:f.t,firstAt:f.at,samples:0,lastMotion:null};
   z.lastTick=f.t;z.lastAt=f.at;z.samples++;z.position={...o.position};
   if(['moving','still with slow breathing'].includes(o.motion))z.lastMotion={t:f.t,at:f.at,position:{...o.position},motion:o.motion};
   next.set(o.id,z);
  }
  for(const id of current.keys())if(!next.has(id))note('visible-identity-ended');
  current=next;last={t:f.t,at:f.at};return {reason:'observed',authority:false,previous};
 }
 return Object.freeze({receive,inspect:()=>structuredClone([...current.values()]),invalidate,stats:()=>({counts:{...counts},retained:current.size}),close(){closed=true;invalidate();}});
}
