// Observer-local visual hypothesis, never firsthand proof or peer receipt.
// A previously visible body is now in a peer's grip after a complete visible
// movement. The actual motor class is separately inferred by own-motion memory.
import {cue,distance} from './peer-cue.mjs';
const id=x=>typeof x==='string'&&/^object:[1-9][0-9]{0,8}$/.test(x);
const point=x=>Number.isFinite(x?.x)&&Number.isFinite(x?.y);
const validGrip=g=>Number.isInteger(g?.slot)&&point(g.position)&&(g.visibility==='empty'||g.visibility==='occupied'&&id(g.body?.id)&&cue(g.body));
const state=g=>g.visibility==='empty'?null:g.body.id;
const reject=reason=>({reason});
export function observePeerCustody(segment,frames,ownOverlaps=[]){
 const s=segment;
 if(!s||typeof s.observer!=='string'||typeof s.peer!=='string'||s.peer===s.observer||!Number.isSafeInteger(s.begin)||!Number.isSafeInteger(s.end)||s.end<=s.begin||!Array.isArray(s.samples)||s.samples.length<4)return reject('no-complete-motion');
 const f=frames.filter(x=>x.t>=s.begin&&x.t<=s.end);
 if(f.length!==s.samples.length+2||f[0]?.t!==s.begin||f.at(-1)?.t!==s.end||f.some((x,i)=>x.actor!==s.observer||x.peer?.id!==s.peer||!x.awake||x.epoch!==s.epoch||x.scene!==s.scene||i&&x.t-f[i-1].t!==15||!point(x.peer.position)||!Array.isArray(x.grips)||x.grips.length!==2||!x.grips.every(validGrip)||new Set(x.grips.map(g=>g.slot)).size!==2||!Array.isArray(x.objects)))return reject('incomplete-visible-window');
 const a=f[0],b=f.at(-1),prior=f.at(-2);
 if(a.peerMotor?.visibility!=='still'||b.peerMotor?.visibility!=='still'||f.slice(1,-1).some((x,i)=>x.peerMotor?.visibility!=='pose'||x.t!==s.samples[i].t)||f.some(x=>distance(x.peer.position,a.peer.position)>20||distance(x.position,a.position)>8))return reject('motion-or-observer-discontinuity');
 const before=new Map(a.grips.map(g=>[g.slot,g])),after=new Map(b.grips.map(g=>[g.slot,g]));
 const changed=b.grips.filter(g=>state(g)!==state(before.get(g.slot)??{}));
 if(changed.length!==1||changed[0].visibility!=='occupied'||before.get(changed[0].slot)?.visibility!=='empty')return reject('no-unique-new-grip');
 const grip=changed[0],source=grip.body.id,key=cue(grip.body);
 if(a.grips.some(g=>state(g)===source)||ownOverlaps.includes(source))return reject('own-or-already-held');
 for(const x of f.slice(0,-1))for(const g of x.grips)if(!before.has(g.slot)||state(g)!==state(before.get(g.slot)))return reject('grip-changed-before-boundary');
 const initial=a.objects.filter(o=>o.id===source);
 if(initial.length!==1||initial[0].scene!==s.scene||initial[0].motion!=='still'||!(initial[0].count>0)||cue(initial[0])!==key||!point(initial[0].position))return reject('no-prior-visible-source');
 const src=initial[0];
 for(const x of f.slice(0,-1)){
  const seen=x.objects.filter(o=>o.id===source);
  if(seen.length!==1||seen[0].scene!==s.scene||seen[0].motion!=='still'||seen[0].count!==src.count||cue(seen[0])!==key||distance(seen[0].position,src.position)>1e-8||distance(x.peer.position,seen[0].position)>80)return reject('source-not-continuously-visible');
 }
 const endSeen=b.objects.filter(o=>o.id===source);
 if(endSeen.length>1||endSeen.length===1&&(cue(endSeen[0])!==key||endSeen[0].count!==src.count))return reject('ambiguous-ending-source');
 if(distance(grip.position,b.peer.position)>10+1e-8)return reject('grip-not-near-peer');
 return {reason:'visible-peer-custody',observer:s.observer,peer:s.peer,epoch:s.epoch,scene:s.scene,t:s.end,at:b.at,begin:s.begin,source,cue:key,anchor:structuredClone(src.position),slot:grip.slot,body:structuredClone(grip.body),sourceStillVisible:endSeen.length===1,provenance:'tentative-observation',effect:'custody-acquired',uncertain:true};
}
