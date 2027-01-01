// A separate observer-visible endpoint, NOT provenance of production,
// source identity or a peer action. Prior unseen item appears in a
// continuously observed peer grip. No private peer inventory/outcome.
import {cue,distance} from './peer-cue.mjs';
const id=x=>typeof x==='string'&&/^object:[1-9][0-9]{0,8}$/.test(x),point=x=>Number.isFinite(x?.x)&&Number.isFinite(x?.y),slot=g=>Number.isInteger(g?.slot)&&point(g.position)&&(g.visibility==='empty'||g.visibility==='occupied'&&id(g.body?.id)&&cue(g.body)),held=g=>g?.visibility==='occupied'?g.body.id:null,no=reason=>({reason,authority:false});
export function observePeerNewHeldAppearance(a,b,ownOverlap){
 if(!a?.awake||!b?.awake||a.actor!==b.actor||a.epoch!==b.epoch||a.scene!==b.scene||!a.peer?.id||a.peer.id===a.actor||a.peer.id!==b.peer?.id||b.t-a.t!==15||!point(a.position)||!point(b.position)||!point(a.peer.position)||!point(b.peer.position)||distance(a.position,b.position)>8||distance(a.peer.position,b.peer.position)>20)return no('unobserved-or-moving');
 if(ownOverlap!==false)return no('possible-own-contact');
 if([a,b].some(x=>!Array.isArray(x.grips)||x.grips.length!==2||!x.grips.every(slot)||new Set(x.grips.map(g=>g.slot)).size!==2||!Array.isArray(x.objects)))return no('grips-or-world-unseen');
 const before=new Map(a.grips.map(g=>[g.slot,g])),changed=b.grips.filter(g=>!before.has(g.slot)||held(before.get(g.slot))!==held(g));
 if(changed.length!==1||changed[0].visibility!=='occupied'||before.get(changed[0].slot)?.visibility!=='empty')return no('no-unique-empty-to-held');
 const g=changed[0],target=g.body.id,k=cue(g.body);
 if(a.grips.some(z=>held(z)===target)||distance(g.position,b.peer.position)>10+1e-8)return no('ambiguous-transition');
 if(a.objects.some(x=>x.id===target))return no('previously-visible-identical-source');
 const later=b.objects.filter(x=>x.id===target);if(later.length>1||later.length===1&&(cue(later[0])!==k||later[0].scene!==b.scene))return no('ambiguous-visible-object');
 return {reason:'new-visible-peer-held-item',authority:false,observer:a.actor,peer:a.peer.id,epoch:a.epoch,scene:a.scene,begin:a.t,t:b.t,at:b.at,target,cue:k,slot:g.slot,appearance:structuredClone(g.body.appearance),source:null,motor:null,provenance:'observed-not-experienced',uncertain:true};
}
