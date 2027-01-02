// Separate research-only actor-local endpoint proof for a shared source
// changing during one's longer paid action. Do not weaken the original
// strict whole-action proof. No peer request, private outcome or hidden
// count is learner input. Require two stable own perceptual frames just
// before the actor's actual attested completion.
import {validatePaidReceipt} from './paid-receipt.mjs';
import {cue} from './peer-cue.mjs';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),pt=x=>x&&Number.isFinite(x.x)&&Number.isFinite(x.y),no=reason=>({ok:false,reason}),str=x=>typeof x==='string'&&x.length>0;
export function attestLocalCompletion(actor,c,frames){
 const v=validatePaidReceipt(actor,c);if(!v.ok)return no(v.reason);
 const {r,clock,token,req}=v,id=r.code==='piece_displaced'?r.resultObjectId:r.code==='piece_detached'?r.materialId:null;
 if(r.ok!==true||!str(id)||id===req.targetId||!Array.isArray(frames)||!Number.isSafeInteger(c.t)||!Number.isSafeInteger(c.endTick)||!pt(c.start.position)||!eq(c.start.position,c.end.position))return no('no-eligible-local-detachment');
 const before=frames.filter(f=>f.actor===actor&&f.epoch===token.epoch&&f.scene===c.start.scene&&f.awake===true&&Number.isSafeInteger(f.t)&&f.t>c.t&&f.t<c.endTick&&f.at>clock.startedAt&&f.at<clock.endedAt).slice(-2);
 if(before.length!==2)return no('no-two-own-preterminal-perceptions');
 const [a,b]=before;
 if(b.t-a.t!==15||c.endTick-b.t>15||clock.endedAt-b.at>.2500001||!eq(a.position,b.position)||!eq(b.position,c.end.position))return no('nonlocal-or-stale-perception');
 // Previously visible peer hand movement earlier in the action is distinct
 // from stable final local perception. If near-peer pose is currently
 // moving/unknown, the endpoint remains uncertain.
 if([a,b].some(f=>f.peer&&f.peerMotor?.visibility!=='still'))return no('ambiguous-current-peer-motion');
 const unique=(xs,id)=>{const r=xs?.filter(o=>o.id===id);return r?.length===1?r[0]:null};
 const start=unique(c.start.objects,req.targetId),x=unique(a.objects,req.targetId),y=unique(b.objects,req.targetId),end=unique(c.end.objects,req.targetId),output=unique(c.end.objects,id);
 if(!start||!x||!y||!end||!output||!cue(start)||![x,y,end].every(o=>cue(o)===cue(start)&&o.scene===start.scene&&o.motion==='still'&&eq(o.position,start.position))||!cue(output)||output.scene!==start.scene||!eq(output.position,start.position)||output.count!==1||!Number.isSafeInteger(start.count)||start.count<=y.count||x.count!==y.count||!Number.isSafeInteger(y.count)||y.count<=0||end.count!==y.count-1)return no('no-stable-single-local-decrement-after-earlier-change');
 if([c.start.objects,a.objects,b.objects].some(xs=>xs.some(o=>o.id===id)))return no('output-not-new-in-own-view');
 const initial=c.start.inventory,after=c.end.inventory;if(!Array.isArray(initial)||!Array.isArray(after)||initial.includes(id))return no('invalid-own-inventory');
 const state=r.code==='piece_displaced'&&!after.includes(id)&&eq(initial,after)?'loose':r.code==='piece_detached'&&!initial.includes(id)&&eq(after,[...initial,id])?'held':null;if(!state)return no('no-exact-local-output-custody');
 return {ok:true,reason:'attested-own-local-completion',actor,session:token.session,epoch:token.epoch,scene:start.scene,event:String(c.completion.eventId),target:req.targetId,cue:cue(start),detail:null,motor:req.type,startedAt:clock.startedAt,endedAt:clock.endedAt,paid:clock.paidSeconds,kind:'source-effect',state,output:id,outputCue:cue(output),beforeTicks:[a.t,b.t],beforeCount:y.count,initialCount:start.count,afterCount:end.count,provenance:'own-paid-and-local-visible-endpoint',conditional:true};
}
