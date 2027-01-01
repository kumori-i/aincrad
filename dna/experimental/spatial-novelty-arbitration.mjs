// Candidate-only generic curiosity. Use the deterministic component of the
// existing native untried-object route novelty (5 - distance / 1500), no
// new reward, semantic meaning, hidden map, random draw, or authority.
// The host must independently attest its optional native choice and route
// and protect prior body, procedure, learned and social priorities.
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),match=(s,x)=>x&&K.every(k=>s[k]===x[k]),valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0;
const no=reason=>({reason,authority:false});
export const SPATIAL_NOVELTY_RULES=Object.freeze({base:5,distanceScale:1500,near:40,vision:400});
const R=SPATIAL_NOVELTY_RULES;
const safe=b=>b&&b.overall==='settled'&&['content','peckish'].includes(b.hunger)&&b.thirst==='quenched'&&['steady','waning'].includes(b.energy)&&b.thermal==='comfortable'&&!['winded','exhausted'].includes(b.stamina)&&!['weary','exhausted'].includes(b.fatigue)&&!['sleepy','struggling to stay awake','groggy'].includes(b.sleepiness)&&b.pain==='none'&&b.sleep==='awake';
export function assessSpatialNovelty(scope,view,attestRoute){
 if(!valid(scope)||!match(scope,view)||typeof attestRoute!=='function'||view.optional!==true||view.protected!==false||view.used!==false||view.lifecycle!=='AWAKE'||!safe(view.body)||!point(view.position)||!Number.isFinite(view.at)||!Array.isArray(view.candidates)||!Array.isArray(view.routes))return no('scope-body-or-ordinary-choice');
 const base=view.base;
 if(!Number.isFinite(base?.score)||!['move','inspect_object','strike','pull','grasp','catch'].includes(base.action?.type)||view.currentKnownUseful!==false)return no('protected-or-unknown-incumbent');
 if(new Set(view.candidates.map(x=>x.id)).size!==view.candidates.length||new Set(view.routes.map(x=>x.id)).size!==view.routes.length)return no('ambiguous-candidate');
 const options=[];
 for(const c of view.candidates){
  if(!match(scope,c)||c.authority!==false||!str(c.id)||!point(c.position)||!Number.isFinite(c.firstSeenAt)||!Number.isFinite(c.lastSeenAt)||!(c.firstSeenAt<=c.lastSeenAt&&c.lastSeenAt<view.at)||!Number.isSafeInteger(c.continuousWitnesses)||c.continuousWitnesses<2||!Number.isSafeInteger(c.sightings)||c.sightings<c.continuousWitnesses||c.provenance!=='own-visible-location-no-observed-near-encounter')continue;
  const d=dist(view.position,c.position);if(d<=R.near||d>R.vision||Math.abs(d-c.distance)>1e-7)continue;
  const r=view.routes.find(x=>x.id===c.id);
  if(!r||!same(r.position,c.position)||r.alreadyOffered!==false||r.option?.type!=='move'||!point(r.option.target)||dist(r.option.target,c.position)>R.near||same(r.option,base.action))continue;
  const native=attestRoute(scope,r);if(!native||!same(native,r))continue;
  const score=R.base-d/R.distanceScale;
  if(score>base.score)options.push({id:c.id,score,action:structuredClone(r.option),location:{...c.position},distance:d,observedAt:c.lastSeenAt});
 }
 options.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 return options.length?{reason:'eligible',authority:false,choice:options[0],base:structuredClone(base)}:no('no-new-route-outranks-ordinary-option');
}
