// A known place can become uncertain again when its personally sensed
// context changes. This registry suggests a new experiment only, not
// a benefit or route. Prior attested reversible experience and actual
// own selected inquiry attempts are separate evidence. A host must
// supply a current optional decision and feasible native route.
export const CONTEXT_REVISIT_RULES=Object.freeze({limit:64,near:40,vision:400});
const R=CONTEXT_REVISIT_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),strings=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(str),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,x)=>x&&K.every(k=>x[k]===s[k]),appearance=c=>c?.appearance&&['shape','texture','color'].every(k=>str(c.appearance[k]))?['shape','texture','color'].map(k=>c.appearance[k]):null,axes=['warmth','wind','precipitation'];
const no=reason=>({reason,authority:false,candidates:[]});
export function createOwnContextRevisitInquiry(scope,attestTransition,attestSelection){
 if(!valid(scope)||typeof attestTransition!=='function'||typeof attestSelection!=='function')throw new TypeError('context revisit scope');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),observations=[],attempts=[];let lastObs=-1,lastAttempt=-1,closed=false,saturated=false;
 function experience(e){
  if(closed)return no('closed');const r=attestTransition(s,e);
  if(!match(s,r)||!str(r.cue?.id)||!point(r.cue?.position)||!strings(r.cue?.appearance,3)||!strings(r.context,2)||!Number.isFinite(r.at)||r.at<=lastObs||![r.before,r.inside,r.after].every(z=>z&&Number.isFinite(z.at)&&point(z.position)&&strings(z.ambient,3))||!(r.before.at<r.inside.at&&r.inside.at<r.after.at&&r.after.at===r.at)||!same(r.before.ambient,r.after.ambient)||same(r.before.ambient,r.inside.ambient))return no('unattested-or-invalid-transition');
  if(observations.length>=R.limit){saturated=true;return no('retained-limit');}
  const p={...s,at:r.at,cue:{id:r.cue.id,position:{...r.cue.position},appearance:[...r.cue.appearance]},context:[...r.context],before:[...r.before.ambient],inside:[...r.inside.ambient],after:[...r.after.ambient]};observations.push(p);lastObs=p.at;return {reason:'recorded-observation',authority:false};
 }
 function selection(e){
  if(closed)return no('closed');const r=attestSelection(s,e);
  if(!match(s,r)||r.provenance!=='own-native-context-revisit-selection'||!str(r.id)||!strings(r.appearance,3)||!strings(r.context,2)||!strings(r.ambient,3)||!point(r.position)||!Number.isFinite(r.at)||r.at<=lastAttempt||r.action?.type!=='move'||!point(r.action.target)||!same(r.action,r.actual)||dist(r.action.target,r.position)>R.near)return no('unattested-or-invalid-selection');
  if(attempts.length>=R.limit){saturated=true;return no('retained-limit');}
  if(attempts.some(x=>x.id===r.id&&same(x.context,r.context)&&same(x.ambient,r.ambient)))return no('same-context-already-selected');
  const p={...s,id:r.id,appearance:[...r.appearance],context:[...r.context],ambient:[...r.ambient],position:{...r.position},at:r.at,action:{type:'move',target:{...r.action.target}},outcome:'unestablished',authority:false};attempts.push(p);lastAttempt=p.at;return {reason:'recorded-selection',authority:false};
 }
 function query(q){
  if(closed||saturated||!match(s,q)||!Number.isFinite(q.at)||q.awake!==true||!point(q.position)||!strings(q.context,2)||!strings(q.ambient,3)||!Array.isArray(q.cues)||q.cues.length>R.limit||new Set(q.cues.map(c=>c.id)).size!==q.cues.length)return no('scope-or-invalid');
  const candidates=[];
  for(const c of q.cues){
   const ap=appearance(c),distance=point(c.position)?dist(q.position,c.position):Infinity;if(!str(c.id)||!ap||c.motion!=='still'||distance<=R.near||distance>R.vision)continue;
   const own=observations.filter(r=>r.at<q.at&&r.cue.id===c.id);
   if(!own.length||own.some(r=>!same(r.cue.appearance,ap)||!same(r.cue.position,c.position)))continue;
   if(own.some(r=>same(r.context,q.context)&&same(r.before,q.ambient))||attempts.some(r=>r.at<q.at&&r.id===c.id&&same(r.appearance,ap)&&same(r.context,q.context)&&same(r.ambient,q.ambient)))continue;
   const tentative=[];
   for(let i=0;i<3;i++){
    const earlier=own.filter(r=>r.before[i]===q.ambient[i]);
    if(!earlier.length||new Set(earlier.map(r=>r.inside[i])).size!==1||earlier[0].inside[i]===q.ambient[i])continue;
    tentative.push({axis:axes[i],expected:earlier[0].inside[i],priorAt:earlier.map(r=>r.at),authority:false});
   }
   if(tentative.length)candidates.push({...s,id:c.id,position:{...c.position},appearance:ap,distance,context:[...q.context],ambient:[...q.ambient],tentative,provenance:'own-known-location-unobserved-current-context',authority:false});
  }
  candidates.sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));return {reason:candidates.length?'previously-observed-location-new-context':'no-unresolved-context',authority:false,candidates};
 }
 return Object.freeze({experience,selection,query,inspect:()=>structuredClone({observations,attempts,saturated}),close(){closed=true;observations.length=0;attempts.length=0;}});
}
