// Observation of physical state change without asserting the action that
// caused it. A visible object's identity persists into a new peer grip.
import {cue,distance} from './peer-cue.mjs';
const id=x=>typeof x==='string'&&/^object:[1-9][0-9]{0,8}$/.test(x);
const point=x=>Number.isFinite(x?.x)&&Number.isFinite(x?.y);
const valid=g=>Number.isInteger(g?.slot)&&point(g.position)&&(g.visibility==='empty'||g.visibility==='occupied'&&id(g.body?.id)&&cue(g.body));
const gripId=g=>g?.visibility==='occupied'?g.body.id:null;
export function visibleCustodyTransition(a,b,ownOverlaps=[]){
 const reject=reason=>({reason});
 if(!a?.awake||!b?.awake||a.actor!==b.actor||a.epoch!==b.epoch||a.scene!==b.scene||a.peer?.id!==b.peer?.id||!a.peer?.id||a.peer.id===a.actor||b.t-a.t!==15||!point(a.position)||!point(b.position)||!point(a.peer.position)||!point(b.peer.position)||distance(a.position,b.position)>8||distance(a.peer.position,b.peer.position)>20)return reject('unobserved-or-moving');
 if([a,b].some(x=>!Array.isArray(x.grips)||x.grips.length!==2||!x.grips.every(valid)||new Set(x.grips.map(g=>g.slot)).size!==2||!Array.isArray(x.objects)))return reject('grips-or-source-unseen');
 const old=new Map(a.grips.map(g=>[g.slot,g])),changed=b.grips.filter(g=>!old.has(g.slot)||gripId(g)!==gripId(old.get(g.slot)));
 if(changed.length!==1||changed[0].visibility!=='occupied'||old.get(changed[0].slot)?.visibility!=='empty')return reject('no-unique-transition');
 const z=changed[0],target=z.body.id,k=cue(z.body);
 if(a.grips.some(g=>gripId(g)===target)||ownOverlaps.includes(target)||distance(z.position,b.peer.position)>10+1e-8)return reject('ambiguous-or-own-transition');
 const source=a.objects.filter(o=>o.id===target);
 if(source.length!==1||source[0].scene!==a.scene||!point(source[0].position)||source[0].motion!=='still'||!(source[0].count>0)||cue(source[0])!==k||distance(source[0].position,a.peer.position)>80)return reject('source-not-identified');
 const later=b.objects.filter(o=>o.id===target);
 if(later.length>1||later.length===1&&(cue(later[0])!==k||later[0].count!==source[0].count))return reject('ambiguous-ending-source');
 return {reason:'visible-custody-transition',observer:a.actor,peer:a.peer.id,epoch:a.epoch,scene:a.scene,begin:a.t,t:b.t,at:b.at,source:target,cue:k,anchor:structuredClone(source[0].position),slot:z.slot,body:structuredClone(z.body),sourceStillVisible:later.length===1,effect:'custody-observed',provenance:'tentative-observation',motor:null};
}
