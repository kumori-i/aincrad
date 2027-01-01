// Predict only observable sensory components, not body relief or a
// feature's purpose. Preserve exact context as higher-confidence evidence;
// one personally experienced reversible change at the same identity
// can form a tentative axis hypothesis, never permit a decision.
// Generalization across identities needs >=2 distinct prior features.
const K=['actor','session','epoch','scene'],AXES=['warmth','wind','precipitation'],R=Object.freeze({limit:64,minOtherFeatures:2});
export const AMBIENT_AXIS_TRANSFER_RULES=R;
const str=x=>typeof x==='string'&&x.length>0&&x.length<=512,strings=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(str),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),match=(s,x)=>x&&K.every(k=>s[k]===x[k]),scopeOk=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const no=reason=>({reason,authority:false,axes:[]});
export function createOwnAmbientAxisTransfer(scope,attestOwnTransition){
 if(!scopeOk(scope)||typeof attestOwnTransition!=='function')throw new TypeError('own ambient axis scope');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),records=[];let last=-1,closed=false;
 function receive(e){
  if(closed)return no('closed');const r=attestOwnTransition(s,e);
  if(!match(s,r)||!str(r.cue?.id)||!strings(r.cue?.appearance,3)||!strings(r.context,2)||!Number.isFinite(r.at)||r.at<=last||![r.before,r.inside,r.after].every(z=>z&&Number.isFinite(z.at)&&point(z.position)&&strings(z.ambient,3))||
    !(r.before.at<r.inside.at&&r.inside.at<r.after.at&&r.after.at===r.at)||!same(r.before.ambient,r.after.ambient)||same(r.before.ambient,r.inside.ambient)||same(r.before.position,r.inside.position)||same(r.inside.position,r.after.position))return no('unattested-or-invalid');
  const q={...s,at:r.at,cue:{id:r.cue.id,appearance:[...r.cue.appearance]},context:[...r.context],before:structuredClone(r.before),inside:structuredClone(r.inside),after:structuredClone(r.after)};last=r.at;records.push(q);if(records.length>R.limit)records.shift();return {reason:'recorded',authority:false};
 }
 function query(q){
  if(closed||!match(s,q)||!str(q.cue?.id)||!strings(q.cue?.appearance,3)||!strings(q.context,2)||!strings(q.ambient,3)||!Number.isFinite(q.at))return no('scope-or-invalid');
  const prior=records.filter(r=>r.at<q.at&&same(r.cue.appearance,q.cue.appearance)),axes=[];
  for(let i=0;i<3;i++){
   const eligible=prior.filter(r=>r.before.ambient[i]===q.ambient[i]),exact=eligible.filter(r=>same(r.context,q.context)&&same(r.before.ambient,q.ambient)),own=eligible.filter(r=>r.cue.id===q.cue.id);
   const other=[...new Map(eligible.filter(r=>r.cue.id!==q.cue.id).map(r=>[r.cue.id,r])).values()];
   // Prefer exact context even when it contradicts the broader history.
   // Contradictory evidence inside a chosen tier abstains, never fall
   // through to a more convenient tier or cherry-pick favorable outcomes.
   let rows,tier;
   if(exact.length){rows=exact;tier='exact-context';}
   else if(own.length){rows=own;tier='same-identity-cross-context-tentative';}
   else if(other.length>=R.minOtherFeatures){rows=other;tier='distinct-similar-features-tentative';}
   else{axes.push({axis:AXES[i],reason:'insufficient-prior',authority:false});continue;}
   // Cross-identity contradictions cannot be erased by latest observation.
   // Exact own-source and cross-context tiers include all retained prior rows.
   const conflict=tier==='distinct-similar-features-tentative'&&eligible.some(r=>r.cue.id!==q.cue.id&&r.inside.ambient[i]!==rows.find(x=>x.cue.id===r.cue.id)?.inside.ambient[i]);
   const values=new Set(rows.map(r=>r.inside.ambient[i]));
   if(conflict||values.size!==1){axes.push({axis:AXES[i],reason:'contradictory',tier,support:rows.length,authority:false});continue;}
   axes.push({axis:AXES[i],reason:'tentative-axis',tier,expected:rows[0].inside.ambient[i],support:rows.length,distinctFeatures:new Set(rows.map(r=>r.cue.id)).size,priorAt:rows.map(r=>r.at),authority:false});
  }
  return {reason:axes.some(x=>x.reason==='tentative-axis')?'sensory-axis-hypothesis':'insufficient-or-contradictory',authority:false,axes};
 }
 return Object.freeze({receive,query,inspect:()=>structuredClone(records),close(){closed=true;records.length=0;}});
}
