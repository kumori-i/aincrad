// Different endpoint, not a relaxation of strict typed detachment.
// An actor can directly know that a new visible item is now in its
// own custody even when the coarse source count did not visibly fall.
import {validatePaidReceipt} from './paid-receipt.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
import {cue} from './peer-cue.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),id=x=>typeof x==='string'&&/^object:[1-9][0-9]{0,8}$/.test(x),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const no=reason=>({ok:false,reason});
export function attestOwnProducedOutput(actor,c){
 const v=validatePaidReceipt(actor,c);if(!v.ok)return v;
 const {req,r,clock,token}=v,{start,end,completion}=c;
 if(req.type!=='pull'||r.ok!==true||r.code!=='piece_detached'||!id(r.materialId)||r.materialId===req.targetId||r.resultObjectId!==undefined||r.ingestionId!==undefined)return no('not-native-new-output');
 const duration=DISCOVERY_RULES.durations[req.type];if(!Number.isFinite(duration)||clock.paidSeconds+1e-8<duration*DISCOVERY_RULES.minimumCostMultiplier||clock.paidSeconds>duration+1e-8)return no('incomplete-paid-work');
 if(!Array.isArray(start.objects)||!Array.isArray(end.objects)||!Array.isArray(start.inventory)||!Array.isArray(end.inventory)||!same(start.position,end.position))return no('observation-uncertain');
 const valid=a=>a.every(id)&&new Set(a).size===a.length;
 if(!valid(start.inventory)||!valid(end.inventory)||start.inventory.includes(r.materialId)||!same(end.inventory,[...start.inventory,r.materialId]))return no('not-exact-new-own-custody');
 const bs=start.objects.filter(x=>x.id===req.targetId),as=end.objects.filter(x=>x.id===req.targetId),newItem=end.objects.filter(x=>x.id===r.materialId);
 if(bs.length!==1||as.length!==1||newItem.length!==1||start.objects.some(x=>x.id===r.materialId))return no('ambiguous-or-previously-visible-item');
 const [b]=bs,[a]=as,[o]=newItem;
 if(b.scene!==start.scene||a.scene!==end.scene||o.scene!==end.scene||!point(b.position)||!point(a.position)||!point(o.position)||!same(a.position,b.position)||!cue(b)||cue(a)!==cue(b)||!cue(o)||!(Number.isFinite(b.count)&&b.count>0&&Number.isFinite(a.count)&&a.count>=0&&Number.isFinite(o.count)&&o.count>0)||Math.hypot(o.position.x-b.position.x,o.position.y-b.position.y)>DISCOVERY_RULES.reach)return no('source-or-output-appearance-uncertain');
 return {ok:true,effect:'new-visible-owned-output',authority:false,actor,token:structuredClone(token),eventId:completion.eventId,request:structuredClone(req),clock,sourceBefore:structuredClone(b),sourceAfter:structuredClone(a),output:structuredClone(o),visibleCountDelta:a.count-b.count,inventoryBefore:[...start.inventory],inventoryAfter:[...end.inventory]};
}
