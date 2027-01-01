// An observer may remember that a complete witnessed action left a specific
// visible object unchanged. This is tentative sensory evidence, NOT proof
// of the peer's actual action, intention, private outcome, or physical failure.
const keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),samePt=(a,b)=>point(a)&&point(b)&&a.x===b.x&&a.y===b.y;
const cue=o=>o?.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
export const VISIBLE_NO_CHANGE_RULES=Object.freeze({frameStep:15,maxRadius:24,minFrames:3,limit:64});
const R=VISIBLE_NO_CHANGE_RULES;
export function recognizeVisibleNoChange(scope,recognition,frames,ownEpisodes){
 const no=(reason,extra={})=>({reason,authority:false,...extra});
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!stamp(scope.epoch)||
 recognition?.actor!==scope.actor||recognition.scene!==scope.scene||!str(recognition.peer)||recognition.peer===scope.actor||
 !stamp(recognition.begin)||!stamp(recognition.t)||recognition.t<=recognition.begin||
 recognition.all?.calibrated?.reason!=='tentative-own-motion-match'||!str(recognition.all.calibrated.label)||
 !stamp(recognition.all.calibrated.ownEvent)||!stamp(recognition.all.calibrated.ownEnd)||recognition.all.calibrated.ownEnd>=recognition.begin||
 !Array.isArray(frames)||!Array.isArray(ownEpisodes)||frames.length<R.minFrames)return no('scope-or-no-complete-own-motion');
 const first=frames[0],last=frames.at(-1),peer=recognition.peer;
 if(first.t!==recognition.begin||last.t!==recognition.t||first.peerMotor?.visibility!=='still'||last.peerMotor?.visibility!=='still'||first.peerLocalContact?.visibility==='radius'||last.peerLocalContact?.visibility==='radius')return no('no-observed-motion-boundaries');
 for(let i=0;i<frames.length;i++){const f=frames[i];if(f.actor!==scope.actor||f.epoch!==scope.epoch||f.scene!==scope.scene||f.peer?.id!==peer||!f.awake||!point(f.peer.position)||!point(f.position)||!Number.isFinite(f.at)||
 i>0&&f.t-frames[i-1].t!==R.frameStep||!samePt(f.peer.position,first.peer.position)||!Array.isArray(f.objects)||!Array.isArray(f.grips)||f.grips.some(g=>!['occupied','empty'].includes(g.visibility)))return no('visibility-gap-or-unresolved-grip');}
 let source=null,sourceCue=null;
 for(const f of frames.slice(1,-1)){
  const local=f.peerLocalContact;if(local?.visibility!=='radius'||!Number.isFinite(local.value)||local.value<=0||local.value>R.maxRadius)return no('missing-local-contact-sample');
  const candidates=f.objects.filter(o=>o.scene===scope.scene&&str(o.id)&&o.motion==='still'&&Number.isFinite(o.count)&&o.count>0&&cue(o)&&point(o.position)&&!f.grips.some(g=>g.visibility==='occupied'&&g.body?.id===o.id)&&distance(o.position,f.peer.position)<=local.value+1e-8);
  if(candidates.length!==1)return no('ambiguous-contact-envelope',{n:candidates.length});
  if(source===null){source=candidates[0].id;sourceCue=cue(candidates[0]);}
  else if(source!==candidates[0].id||sourceCue!==cue(candidates[0]))return no('changing-contact-candidate');
 }
 if(!source)return no('no-observed-candidate');
 const before=first.objects.find(o=>o.id===source);
 if(!before||before.scene!==scope.scene||!point(before.position)||cue(before)!==sourceCue||before.motion!=='still'||!(before.count>0))return no('no-visible-prior-source');
 for(const f of frames){const sameSource=f.objects.filter(o=>o.id===source);if(sameSource.length!==1||sameSource[0].scene!==scope.scene||sameSource[0].count!==before.count||sameSource[0].motion!=='still'||cue(sameSource[0])!==sourceCue||!samePt(sameSource[0].position,before.position)||f.grips.some(g=>g.visibility==='occupied'&&g.body?.id===source))return no('source-changed-or-not-visible');}
 if(ownEpisodes.some(r=>r.actor===scope.actor&&r.epoch===scope.epoch&&r.scene===scope.scene&&r.target===source&&stamp(r.start)&&stamp(r.end)&&r.start<=last.t&&r.end>=first.t))return no('overlapping-own-action');
 return {reason:'visible-no-change',authority:false,record:{...scope,peer,source,cue:sourceCue,motor:recognition.all.calibrated.label,begin:first.t,t:last.t,at:last.at,ownMotionEvent:recognition.all.calibrated.ownEvent,ownMotionEnd:recognition.all.calibrated.ownEnd,sourceCount:before.count,sourcePosition:{...before.position},visibleFrames:frames.length,provenance:'observed-not-experienced',effect:'no-visible-change',uncertain:true}};
}
