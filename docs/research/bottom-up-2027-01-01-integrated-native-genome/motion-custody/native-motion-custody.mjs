import {attestReachEnvelope} from './reach-envelope.mjs';
import {validatePaidReceipt} from './paid-receipt.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
import {CONFIG} from './source/src/config.js';
import {OZARK_WORLD_PROFILE} from './source/src/ozark-world-geometry.js';
import {cue} from './peer-cue.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),id=x=>typeof x==='string'&&/^object:[1-9][0-9]{0,8}$/.test(x),reject=reason=>({ok:false,reason});
const bound=2*(CONFIG.walkSpeed*CONFIG.sprintMultiplier+OZARK_WORLD_PROFILE.currentMaxSpeed);
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const validInventory=a=>Array.isArray(a)&&a.every(id)&&new Set(a).size===a.length;
export function attestMotionCustody(actor,c,samples){
 const v=validatePaidReceipt(actor,c);if(!v.ok)return v;
 const {req,r,token,clock}=v,{start,end,liveExperiment:e,liveEvent:event,completion}=c;
 if(req.type!=='grasp'||r.ok!==true||r.code!=='object_held'||r.materialId!==req.targetId||[r,e,event.details.result].some(x=>x.resultObjectId!==undefined||x.ingestionId!==undefined))return reject('not-same-object-custody');
 if(clock.paidSeconds+1e-8<DISCOVERY_RULES.durations.grasp*DISCOVERY_RULES.minimumCostMultiplier||clock.paidSeconds>DISCOVERY_RULES.durations.grasp+1e-8)return reject('incomplete-motor-work');
 if(!point(start.position)||!point(end.position)||!Array.isArray(start.objects)||!Array.isArray(end.objects)||!validInventory(start.inventory)||!validInventory(end.inventory)||start.inventory.includes(req.targetId)||!same(end.inventory,[...start.inventory,req.targetId]))return reject('inventory-or-objects');
 const xs=start.objects.filter(o=>o.id===req.targetId),ys=end.objects.filter(o=>o.id===req.targetId);
 if(xs.length!==1||ys.length!==1||!same(xs[0],ys[0])||xs[0].scene!==start.scene||xs[0].motion!=='still'||!(xs[0].count>0)||!cue(xs[0]))return reject('unobserved-or-changed-source');
 const target=xs[0],isTarget=o=>o&&o.id===target.id&&o.scene===target.scene&&o.motion==='still'&&o.count===target.count&&cue(o)===cue(target)&&same(o.position,target.position);
 if(!Array.isArray(samples))return reject('no-own-interior-observations');
 const interior=samples.filter(s=>s.t>c.t&&s.t<c.endTick);
 if(!interior.length)return reject('no-own-interior-observations');
 let last=c.t;
 for(const s of interior){
  if(s.actor!==actor||s.epoch!==token.epoch||s.scene!==start.scene||!point(s.position)||!Number.isFinite(s.at)||!same(s.token,token)||!s.awake||!isTarget(s.source)||!same(s.inventory,start.inventory)||!Number.isSafeInteger(s.t)||s.t<=last||s.t-last>15||Math.abs(s.at-(clock.startedAt+(s.t-c.t)*CONFIG.fixedStep))>1e-8)return reject('interior-scope-source-inventory-gap');
  last=s.t;
 }
 if(c.endTick-last>15||Math.abs(clock.endedAt-clock.startedAt-(c.endTick-c.t)*CONFIG.fixedStep)>1e-8)return reject('end-gap');
 const relative=(at,position,source)=>({at,relative:{x:position.x-source.position.x,y:position.y-source.position.y}});
 const readings=[relative(clock.startedAt,start.position,target),...interior.map(s=>relative(s.at,s.position,s.source)),relative(clock.endedAt,end.position,ys[0])];
 const reach=attestReachEnvelope(readings,{reach:DISCOVERY_RULES.reach,maxRelativeSpeed:bound,maxGapSeconds:15*CONFIG.fixedStep});
 if(!reach.ok)return reach;
 return {ok:true,kind:'change',effect:'motion-observed-custody',actor,token:structuredClone(token),eventId:completion.eventId,request:structuredClone(req),clock,reach,displacement:Math.hypot(start.position.x-end.position.x,start.position.y-end.position.y),source:structuredClone(target),inventoryBefore:[...start.inventory],inventoryAfter:[...end.inventory]};
}
