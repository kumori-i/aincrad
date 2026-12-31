import {cue,distance} from './peer-cue.mjs';
const p=x=>Number.isFinite(x?.x)&&Number.isFinite(x?.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const grips=f=>Array.isArray(f?.grips)&&f.grips.length===2&&new Set(f.grips.map(g=>g.slot)).size===2&&f.grips.every(g=>Number.isInteger(g.slot)&&p(g.position)&&(g.visibility==='empty'||g.visibility==='occupied'&&typeof g.body?.id==='string'&&cue(g.body)))?f.grips.map(g=>[g.slot,g.visibility,g.body?.id??null,g.body?cue(g.body):null]).sort((a,b)=>a[0]-b[0]):null;
const stable=(a,b)=>a?.id===b?.id&&a.scene===b.scene&&a.motion==='still'&&b.motion==='still'&&a.count===b.count&&a.count>0&&cue(a)&&cue(a)===cue(b)&&p(a.position)&&p(b.position)&&distance(a.position,b.position)<=1e-8;
export function observeStableSource(segment,frames,prediction,ownOverlapIds=[]){
 const reject=reason=>({reason}),s=segment;
 if(!s||s.peer===s.observer||!prediction?.label||prediction.reason!=='tentative-own-motion-match'||!Number.isSafeInteger(prediction.ownEnd)||prediction.ownEnd>=s.begin||!['pull','grasp','strike'].includes(prediction.label))return reject('no-own-motion-match');
 const fs=frames.filter(f=>f.t>=s.begin&&f.t<=s.end);
 if(fs.length!==1+(s.end-s.begin)/15||fs.length<6||fs[0].t!==s.begin||fs.at(-1).t!==s.end)return reject('incomplete-visibility');
 const a=fs[0],b=fs.at(-1);
 if(a.peerMotor?.visibility!=='still'||b.peerMotor?.visibility!=='still'||fs.some((f,i)=>!f.awake||f.actor!==s.observer||f.epoch!==s.epoch||f.scene!==s.scene||f.peer?.id!==s.peer||!p(f.position)||!p(f.peer.position)||!Array.isArray(f.objects)||i&&f.t-fs[i-1].t!==15)||distance(a.position,b.position)>8||distance(a.peer.position,b.peer.position)>20)return reject('scope-or-motion');
 const oldGrip=grips(a),newGrip=grips(b);if(!oldGrip||!newGrip||!same(oldGrip,newGrip))return reject('grip-transition-or-unseen');
 // Infer direction from observable hand positions, never contactPoint or peer target.
 let longest=null;
 for(const x of s.samples){const g=x.geometry;if(!p(g?.body)||g.hands?.length!==2||!g.hands.every(p))return reject('missing-pose');const v={x:(g.hands[0].x+g.hands[1].x)/2-g.body.x,y:(g.hands[0].y+g.hands[1].y)/2-g.body.y};const len=Math.hypot(v.x,v.y);if(!longest||len>longest.len)longest={...v,len,origin:g.body};}
 if(!longest||longest.len<2)return reject('no-direction');
 const candidates=a.objects.filter(o=>{
  if(o.scene!==a.scene||o.motion!=='still'||!p(o.position)||!(o.count>0)||!cue(o))return false;
  const dx=o.position.x-longest.origin.x,dy=o.position.y-longest.origin.y,d=Math.hypot(dx,dy);
  return d>1e-8&&d<=80&&(dx*longest.x+dy*longest.y)/(d*longest.len)>=.98;
 });
 if(candidates.length!==1)return reject('ambiguous-source-direction');
 const source=candidates[0];
 if(ownOverlapIds.includes(source.id))return reject('own-overlap');
 for(const f of fs){
  const xs=f.objects.filter(o=>o.id===source.id);
  if(xs.length!==1||!stable(source,xs[0]))return reject('source-change-or-unseen');
 }
 const localBefore=a.objects.filter(o=>p(o.position)&&distance(o.position,a.peer.position)<=80),localAfter=b.objects.filter(o=>p(o.position)&&distance(o.position,b.peer.position)<=80);
 if(localAfter.some(o=>!a.objects.some(x=>x.id===o.id))||localBefore.some(o=>{const post=b.objects.find(x=>x.id===o.id);return post&&post.count!==o.count;}))return reject('other-visible-local-change');
 return {reason:'tentative-stable-source',observer:s.observer,peer:s.peer,epoch:s.epoch,scene:s.scene,begin:s.begin,t:s.end,at:b.at,source:source.id,cue:cue(source),motor:prediction.label,anchor:structuredClone(source.position),ownMotionProof:prediction.ownEvent,effect:'no-visible-detachment-or-custody',provenance:'tentative-observation'};
}
