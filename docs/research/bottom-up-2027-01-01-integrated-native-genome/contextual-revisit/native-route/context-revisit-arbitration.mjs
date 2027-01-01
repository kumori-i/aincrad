// Select a tentative experiment at a personally known visible place in
// an unresolved current sensory context. Context novelty replaces
// virgin-location novelty; same existing native deterministic route
// base (5 - distance/1500), no expected bodily benefit or reward.
// Current body, actual native optional rank and route attestations
// are kept separate; host must protect all established decisions.
export const CONTEXT_REVISIT_ARBITRATION_RULES=Object.freeze({base:5,distanceScale:1500,near:40,vision:400});
const R=CONTEXT_REVISIT_ARBITRATION_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),strings=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(str),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,x)=>x&&K.every(k=>s[k]===x[k]),axes=['warmth','wind','precipitation'];
const no=reason=>({reason,authority:false});
const safe=b=>b&&b.overall==='settled'&&['content','peckish'].includes(b.hunger)&&b.thirst==='quenched'&&['steady','waning'].includes(b.energy)&&b.thermal==='comfortable'&&!['winded','exhausted'].includes(b.stamina)&&!['weary','exhausted'].includes(b.fatigue)&&!['sleepy','struggling to stay awake','groggy'].includes(b.sleepiness)&&b.pain==='none'&&b.sleep==='awake';
export function assessContextRevisit(scope,v,attestContext,attestRoute){
 if(!valid(scope)||!match(scope,v)||typeof attestContext!=='function'||typeof attestRoute!=='function'||v.optional!==true||v.protected!==false||v.used!==false||v.lifecycle!=='AWAKE'||!safe(v.body)||!point(v.position)||!Number.isFinite(v.at)||!strings(v.context,2)||!strings(v.ambient,3)||!Array.isArray(v.candidates)||!Array.isArray(v.routes))return no('scope-body-or-ordinary-choice');
 const base=v.base;if(!Number.isFinite(base?.score)||!['move','inspect_object','strike','pull','grasp','catch'].includes(base.action?.type)||v.currentKnownUseful!==false)return no('protected-or-unknown-incumbent');
 if(new Set(v.candidates.map(x=>x.id)).size!==v.candidates.length||new Set(v.routes.map(x=>x.id)).size!==v.routes.length)return no('ambiguous-candidate');
 const options=[];
 for(const c of v.candidates){
  if(!match(scope,c)||c.authority!==false||c.provenance!=='own-known-location-unobserved-current-context'||!str(c.id)||!point(c.position)||!strings(c.appearance,3)||!same(c.context,v.context)||!same(c.ambient,v.ambient)||!Array.isArray(c.tentative)||!c.tentative.length)continue;
  if(!c.tentative.every(x=>axes.includes(x.axis)&&str(x.expected)&&x.expected!==v.ambient[axes.indexOf(x.axis)]&&x.authority===false&&Array.isArray(x.priorAt)&&x.priorAt.length&&x.priorAt.every(t=>Number.isFinite(t)&&t<v.at)))continue;
  const distance=dist(v.position,c.position);if(distance<=R.near||distance>R.vision||Math.abs(distance-c.distance)>1e-7)continue;
  const evidence=attestContext(scope,c);if(!evidence||!same(evidence,c))continue;
  const r=v.routes.find(x=>x.id===c.id);
  if(!r||!same(r.position,c.position)||r.option?.type!=='move'||!point(r.option.target)||dist(r.option.target,c.position)>R.near||same(r.option,base.action))continue;
  const own=attestRoute(scope,r);if(!own||!same(own,r))continue;
  const score=R.base-distance/R.distanceScale;
  if(score>base.score)options.push({id:c.id,score,action:structuredClone(r.option),location:{...c.position},distance,context:[...c.context],ambient:[...c.ambient],tentative:structuredClone(c.tentative),appearance:[...c.appearance]});
 }
 options.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 return options.length?{reason:'eligible-context-revisit',authority:false,choice:options[0],base:structuredClone(base)}:no('no-unresolved-context-outranks-ordinary-option');
}
