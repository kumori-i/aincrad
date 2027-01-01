import {createEndpointReachMemory} from './endpoint-reach-memory.mjs';
import {validatePaidReceipt} from './paid-receipt.mjs';
import {cue} from './peer-cue.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const fail=reason=>({ok:false,reason});
export function attestEndpoint(actor,c){
 const v=validatePaidReceipt(actor,c);if(!v.ok)return v;
 const {start,end}=c,{token,req,clock}=v;
 if(!Array.isArray(start.objects)||!Array.isArray(end.objects)||!point(start.position)||!point(end.position)||!Array.isArray(start.inventory)||start.inventory.includes(req.targetId))return fail('geometry-or-held-start');
 const xs=start.objects.filter(x=>x.id===req.targetId),ys=end.objects.filter(x=>x.id===req.targetId);
 const x=xs[0],y=ys[0];
 if(xs.length!==1||ys.length!==1||x.scene!==start.scene||y.scene!==end.scene||!cue(x)||cue(x)!==cue(y)||!point(x.position)||!point(y.position)||!Number.isFinite(x.count)||x.count<=0||!Number.isFinite(y.count)||y.count<=0||!['still','moving'].includes(x.motion))return fail('unobserved-or-changed-target');
 const d0=distance(start.position,x.position),d1=distance(end.position,y.position),reach=DISCOVERY_RULES.reach;
 if(d0>reach)return fail('start-outside');
 const scope={actor,session:token.session,epoch:token.epoch,scene:start.scene};
 const common={...scope,target:req.targetId,motor:req.type,motion:x.motion,margin:d0<=reach/2?'inner':'outer',sequence:token.sequence};
 return {ok:true,query:{...common,at:clock.startedAt},record:{...common,at:clock.endedAt,endpoint:d1<=reach?'within':'outside'},geometry:{start:d0,end:d1,reach,paid:clock.paidSeconds}};
}
export function createNativeEndpointReach(scope){
 let permit=null;
 const mdl=createEndpointReachMemory(scope,(actor,r)=>actor===scope.actor&&r===permit?r:null);
 return Object.freeze({observe(c){const p=attestEndpoint(scope.actor,c);if(!p.ok)return null;permit=p.record;try{return mdl.receive(permit)}finally{permit=null;}},predict:mdl.predict,inspect:mdl.inspect,stats:mdl.stats,close:mdl.close});
}
