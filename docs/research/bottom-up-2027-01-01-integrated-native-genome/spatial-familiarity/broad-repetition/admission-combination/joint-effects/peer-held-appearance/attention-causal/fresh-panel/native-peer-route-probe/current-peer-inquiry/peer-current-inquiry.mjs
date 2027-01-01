// Candidate-only social inquiry toward an actually seen independent body.
// Prior firsthand *observation* of an uncertain appearance is evidence of
// an information source, not a skill, reward, intention or future location.
// The trusted host separately attests observation and today's native route.
export const CURRENT_PEER_INQUIRY_RULES=Object.freeze({base:5,distanceScale:1500,nearTie:1.5,near:80,vision:400,maxFrameTicks:15,recordLimit:64});
const R=CURRENT_PEER_INQUIRY_RULES,K=['actor','session','epoch','scene'];
const str=x=>typeof x==='string'&&x.length>0&&x.length<=512,point=x=>!!x&&Number.isFinite(x.x)&&Number.isFinite(x.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]);
const safe=b=>b&&b.overall==='settled'&&['content','peckish'].includes(b.hunger)&&b.thirst==='quenched'&&['steady','waning'].includes(b.energy)&&b.thermal==='comfortable'&&['easy breathing','breathing hard'].includes(b.stamina)&&['fresh','tired'].includes(b.fatigue)&&['alert','drowsy'].includes(b.sleepiness)&&b.pain==='none'&&b.sleep==='awake';
const no=reason=>({reason,authority:false});
export function assessCurrentPeerInquiry(scope,q,observations,attestRoute,attestObservation){
 if(!match(scope,q?.scope)||q.actor!==scope.actor||q.optional!==true||q.protected!==false||q.used!==false||q.currentKnownUseful!==false||q.lifecycle!=='AWAKE'||!safe(q.body)||typeof attestRoute!=='function'||typeof attestObservation!=='function')return no('scope-body-or-priority');
 if(!Number.isSafeInteger(q.t)||!Number.isFinite(q.at)||!point(q.position)||!str(q.peer?.id)||q.peer.id===scope.actor||!point(q.peer.position)||q.prior?.peer?.id!==q.peer.id||!point(q.prior.peer.position)||!Number.isSafeInteger(q.prior.t)||!Number.isFinite(q.prior.at)||q.prior.t>=q.t||q.t-q.prior.t>R.maxFrameTicks||q.prior.at>=q.at||!same(q.position,q.prior.position))return no('no-current-continuous-peer');
 const d=dist(q.position,q.peer.position);
 if(!Number.isFinite(q.distance)||Math.abs(d-q.distance)>1e-7||d<=R.near||d>R.vision)return no('peer-out-of-range-or-already-near');
 if(!q.route||q.route.type!=='move'||!point(q.route.target)||dist(q.route.target,q.peer.position)>R.near||!Array.isArray(q.choices)||!q.choices.length||q.choices.some(c=>!Number.isFinite(c.score)||!str(c.action?.type)))return no('no-attested-native-route');
 if(!same(q.base,q.choices[0])||!['move','inspect_object','strike','pull','grasp','catch'].includes(q.base.action.type))return no('protected-or-unknown-incumbent');
 if(same(q.base.action,q.route)||q.base.action.type==='move'&&point(q.base.action.target)&&dist(q.base.action.target,q.peer.position)<=R.near)return no('ordinary-already-approaches');
 const matches=q.choices.flatMap((c,index)=>same(c.action,q.route)?[{c,index}]:[]);
 if(matches.length>1||q.alreadyOffered!==(matches.length===1))return no('ambiguous-native-option');
 const routeAttestation=attestRoute(scope,q);if(!routeAttestation||!same(routeAttestation,q))return no('no-attested-native-route');
 if(!Array.isArray(observations)||observations.length>R.recordLimit)return no('no-own-observation');
 const memories=[];
 for(const record of observations){
  const x=attestObservation(scope,record);
  if(!x||!same(x,record)||x.observer!==scope.actor||x.session!==scope.session||x.epoch!==scope.epoch||x.scene!==scope.scene||x.peer!==q.peer.id||x.reason!=='new-visible-peer-held-item'||x.provenance!=='observed-not-experienced'||x.authority!==false||x.uncertain!==true||x.source!==null||x.motor!==null||!str(x.target)||!str(x.cue)||!Number.isSafeInteger(x.begin)||!Number.isSafeInteger(x.t)||x.t-x.begin!==R.maxFrameTicks||x.t>=q.t||!Number.isFinite(x.at)||x.at>=q.at)continue;
  memories.push(x);
 }
 if(!memories.length)return no('no-own-observation');
 const ordinaryScore=matches.length?matches[0].c.score:R.base-d/R.distanceScale;
 if(ordinaryScore>q.base.score||!(ordinaryScore+R.nearTie>q.base.score))return no('no-social-near-tie');
 const observation=memories.sort((a,b)=>b.t-a.t||a.target.localeCompare(b.target))[0];
 return {reason:'eligible',authority:false,action:structuredClone(q.route),base:structuredClone(q.base),ordinaryScore,score:ordinaryScore+R.nearTie,prior:structuredClone(observation),index:matches[0]?.index??null,peer:{id:q.peer.id,position:{...q.peer.position}},distance:d};
}
