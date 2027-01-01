// Bind a previously qualified visible custody transition to an independently
// calibrated observer-owned motion match. Correlation is tentative; no
// private peer action labels/outcome or decision authority.
const keys=['actor','session','epoch','scene'],own=(s,x)=>x&&keys.every(k=>s[k]===x[k]),s0=(x)=>typeof x==='string'&&x.length>0,
 stamp=x=>Number.isSafeInteger(x)&&x>=0,point=x=>x&&Number.isFinite(x.x)&&Number.isFinite(x.y),
 samePoint=(a,b)=>point(a)&&point(b)&&a.x===b.x&&a.y===b.y,
 dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),
 cue=x=>x?.appearance&&['shape','color','texture'].every(k=>typeof x.appearance[k]==='string')?JSON.stringify(['shape','color','texture'].map(k=>x.appearance[k])):null;
export const CUSTODY_MOTOR_BINDING_RULES=Object.freeze({frameStep:15,maxRadius:24,minFrames:3,minOwnExamples:2,limit:64});
const R=CUSTODY_MOTOR_BINDING_RULES;
function bind(scope,transition,recognition,frames,ownEpisodes,attestTransition,resolveIdentity){
 const no=(reason)=>({reason,authority:false});
 if(!scope||!['actor','session','scene'].every(k=>s0(scope[k]))||!stamp(scope.epoch)||typeof attestTransition!=='function')return no('scope');
 const h=attestTransition(scope.actor,transition);
 if(!h||h.reason!=='visible-custody-transition'||h.observer!==scope.actor||h.peer===scope.actor||h.epoch!==scope.epoch||h.scene!==scope.scene||!s0(h.peer)||!s0(h.source)||!s0(h.cue)||!point(h.anchor)||h.effect!=='custody-observed'||h.provenance!=='tentative-observation'||h.motor!==null||h.body?.id!==h.source||cue(h.body)!==h.cue)return no('unqualified-custody');
 const p=recognition?.all?.calibrated,cv=p?.calibration;
 if(recognition?.actor!==scope.actor||recognition.peer!==h.peer||recognition.scene!==scope.scene||recognition.t!==h.t||!stamp(recognition.begin)||recognition.begin>=h.begin||!stamp(h.t)||h.begin!==h.t-R.frameStep||p?.reason!=='tentative-own-motion-match'||!s0(p.label)||!stamp(p.ownEvent)||!stamp(p.ownEnd)||p.ownEnd>=recognition.begin||!Array.isArray(cv?.events)||new Set(cv.events).size<R.minOwnExamples||!cv.events.every(stamp)||!cv.events.includes(p.ownEvent)||!Number.isFinite(cv.bound)||!Number.isFinite(cv.distance)||cv.distance!==p.distance||cv.distance>cv.bound)return no('unqualified-motion');
 if(!Array.isArray(frames)||frames.length<R.minFrames||!Array.isArray(ownEpisodes)||frames[0]?.t!==recognition.begin||frames.at(-1)?.t!==h.t)return no('missing-frame-window');
 const first=frames[0],last=frames.at(-1),source=first.objects?.find(o=>o.id===h.source);
 if(first.peerMotor?.visibility!=='still'||last.peerMotor?.visibility!=='still'||!source||source.scene!==scope.scene||source.motion!=='still'||cue(source)!==h.cue||!samePoint(source.position,h.anchor)||!(source.count>0)||first.peerLocalContact?.visibility==='radius'||last.peerLocalContact?.visibility==='radius')return no('unqualified-boundaries');
 const competitors=new Set();
 for(let i=0;i<frames.length;i++){
  const f=frames[i],end=i===frames.length-1;
  if(f.actor!==scope.actor||f.epoch!==scope.epoch||f.scene!==scope.scene||f.peer?.id!==h.peer||!f.awake||!samePoint(f.peer.position,first.peer.position)||!point(f.position)||i>0&&f.t-frames[i-1].t!==R.frameStep||!Array.isArray(f.objects)||!Array.isArray(f.grips)||f.grips.length!==2||f.grips.some(g=>!['occupied','empty'].includes(g.visibility)))return no('visibility-or-scope-gap');
  if(end){
   const z=f.grips.find(g=>g.slot===h.slot&&g.visibility==='occupied'&&g.body?.id===h.source&&cue(g.body)===h.cue);
   if(!z)return no('unconfirmed-visible-custody');
   continue;
  }
  if(f.grips.some(g=>g.visibility==='occupied'&&g.body?.id===h.source))return no('already-visible-custody');
  const candidates=f.objects.filter(o=>o.id===h.source);
  if(candidates.length!==1||candidates[0].scene!==scope.scene||candidates[0].motion!=='still'||candidates[0].count!==source.count||cue(candidates[0])!==h.cue||!samePoint(candidates[0].position,h.anchor))return no('source-changed');
  if(i===0)continue;
  const local=f.peerLocalContact;
  if(local?.visibility!=='radius'||!Number.isFinite(local.value)||local.value<=0||local.value>R.maxRadius)return no('unknown-contact-envelope');
  const near=f.objects.filter(o=>o.scene===scope.scene&&o.motion==='still'&&o.count>0&&cue(o)&&point(o.position)&&!f.grips.some(g=>g.visibility==='occupied'&&g.body?.id===o.id)&&dist(o.position,f.peer.position)<=local.value+1e-8);
  if(!near.some(o=>o.id===h.source))return no('source-outside-contact-envelope');
  if(near.length!==1){if(!resolveIdentity)return no('ambiguous-contact-envelope');for(const o of near)if(o.id!==h.source)competitors.add(o.id);}
 }
 // Positive identity can resolve a cluttered envelope only if EVERY other
 // possible source is continuously visible and physically unchanged, and
 // none enters a peer grip. An unobserved or changed competitor abstains.
 for(const id of competitors){const o0=first.objects.find(o=>o.id===id);if(!o0||o0.motion!=='still'||!cue(o0)||!(o0.count>0))return no('unresolved-competing-source');
  for(const f of frames){const os=f.objects.filter(o=>o.id===id);if(os.length!==1||os[0].scene!==scope.scene||os[0].motion!=='still'||os[0].count!==o0.count||cue(os[0])!==cue(o0)||!samePoint(os[0].position,o0.position)||f.grips.some(g=>g.visibility==='occupied'&&g.body?.id===id))return no('unresolved-competing-source');}
 }
 if(ownEpisodes.some(r=>r.actor===scope.actor&&r.epoch===scope.epoch&&r.scene===scope.scene&&r.target===h.source&&stamp(r.start)&&stamp(r.end)&&r.start<=h.t&&r.end>=recognition.begin))return no('own-contact-overlap');
 return {reason:'tentative-custody-motor-binding',authority:false,record:{...Object.fromEntries(keys.map(k=>[k,scope[k]])),peer:h.peer,source:h.source,cue:h.cue,begin:recognition.begin,t:h.t,at:h.at,sourceCount:source.count,sourcePosition:structuredClone(h.anchor),motor:p.label,ownMotionEvent:p.ownEvent,ownMotionEnd:p.ownEnd,calibrationEvents:[...cv.events],visibleFrames:frames.length,...(resolveIdentity?{resolvedCompetitors:[...competitors].sort()}:{}),effect:'custody-observed',provenance:'observed-not-experienced',uncertain:true}};
}
export const bindVisibleCustodyMotor=(scope,transition,recognition,frames,ownEpisodes,attestTransition)=>bind(scope,transition,recognition,frames,ownEpisodes,attestTransition,false);
export const bindVisibleCustodyMotorWithResolvedIdentity=(scope,transition,recognition,frames,ownEpisodes,attestTransition)=>bind(scope,transition,recognition,frames,ownEpisodes,attestTransition,true);
export function createTentativeCustodyMotorMemory(scope,attestBinding){
 if(!scope||!['actor','session','scene'].every(k=>s0(scope[k]))||!stamp(scope.epoch)||typeof attestBinding!=='function')throw new TypeError('invalid private custody-motion scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));
 let records=[],last=-1,closed=false;
 function remember(evidence){
  if(closed)return null;const r=attestBinding(s.actor,evidence);
  if(!own(s,r)||r.effect!=='custody-observed'||r.provenance!=='observed-not-experienced'||r.uncertain!==true||!s0(r.peer)||r.peer===s.actor||!s0(r.source)||!s0(r.cue)||!s0(r.motor)||!stamp(r.t)||r.t<last||!stamp(r.begin)||r.begin>=r.t||!stamp(r.ownMotionEvent)||!stamp(r.ownMotionEnd)||r.ownMotionEnd>=r.begin||!Array.isArray(r.calibrationEvents)||new Set(r.calibrationEvents).size<R.minOwnExamples||!r.calibrationEvents.every(stamp)||!r.calibrationEvents.includes(r.ownMotionEvent)||!stamp(r.visibleFrames)||r.visibleFrames<R.minFrames||!Number.isFinite(r.sourceCount)||r.sourceCount<=0||!point(r.sourcePosition)||!Number.isFinite(r.at)||r.at<0||r.resolvedCompetitors!==undefined&&(!Array.isArray(r.resolvedCompetitors)||!r.resolvedCompetitors.every(s0)||new Set(r.resolvedCompetitors).size!==r.resolvedCompetitors.length||r.resolvedCompetitors.includes(r.source))||records.some(x=>x.peer===r.peer&&x.t===r.t&&x.source===r.source))return null;
  const z={...s,peer:r.peer,source:r.source,cue:r.cue,begin:r.begin,t:r.t,at:r.at,sourceCount:r.sourceCount,sourcePosition:structuredClone(r.sourcePosition),motor:r.motor,ownMotionEvent:r.ownMotionEvent,ownMotionEnd:r.ownMotionEnd,calibrationEvents:[...r.calibrationEvents],visibleFrames:r.visibleFrames,...(r.resolvedCompetitors!==undefined?{resolvedCompetitors:[...r.resolvedCompetitors]}:{}),effect:'custody-observed',provenance:'observed-not-experienced',uncertain:true};last=z.t;records.push(z);if(records.length>R.limit)records.shift();return structuredClone(z);
 }
 function query(q){if(closed||!own(s,q)||!s0(q.cue)||!stamp(q.t))return {reason:'scope',records:[],authority:false};
  const earlier=records.filter(r=>r.cue===q.cue&&r.t<q.t);
  return {reason:earlier.length?'tentative-observation':'no-observation',records:structuredClone(earlier),authority:false};}
 return Object.freeze({remember,query,inspect:()=>structuredClone(records),close(){closed=true;records=[];}});
}
