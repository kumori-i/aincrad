// Separate private memory of a physically acquired, still-held output and
// its ACTUALLY interrupted learned purpose. A timeout is not repaired by
// extending the native run; this remains a tentative optional reminder.
// Host must attest own formation/paid interruption and current visible
// custody. No direct action, private peer data or supplied goal value.
const keys=['actor','session','epoch','scene'],same=(s,r)=>r&&keys.every(k=>s[k]===r[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,time=x=>Number.isFinite(x)&&x>=0;
const scopeValid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch);
const needsSet=new Set(['hunger','energy','thirst']),care=new Set(['water','rest','thermal','safety','survival']);
export const DEFERRED_OWN_GOAL_RULES=Object.freeze({limit:64,minDistinctSources:2,nearTie:1.5});
const R=DEFERRED_OWN_GOAL_RULES;
const adverse=rs=>rs.some(r=>r.effect==='discomfort'||r.pain!=='none');
function needs(b){return ['hunger','energy','thirst'].filter(k=>({hunger:['peckish','hungry'],energy:['waning','low'],thirst:['dry mouth','thirsty']})[k].includes(b?.[k]));}
function bodyAllows(b,lifecycle){return lifecycle==='AWAKE'&&b&&!['urgent','unconscious','recovering','distressed'].includes(b.overall)&&!['dry mouth','thirsty','parched','desperate thirst'].includes(b.thirst)&&!['ravenous','faint with hunger'].includes(b.hunger)&&!['winded','exhausted'].includes(b.stamina)&&!['weary','exhausted'].includes(b.fatigue)&&!['sleepy','struggling to stay awake','groggy'].includes(b.sleepiness)&&b.sleep==='awake'&&b.energy!=='depleted'&&b.pain!=='severe'&&!['overheated','shivering'].includes(b.thermal)&&!b.thermal?.startsWith('dangerously');}
function prior(s,rs,cue,at){return rs.filter(r=>same(s,r)&&str(r.outputTarget)&&str(r.sourceTarget)&&str(r.outputCue)&&r.outputCue===cue&&stamp(r.recognitionEvent)&&time(r.recognizedAt)&&r.recognizedAt<at&&['sustained','water relief','discomfort','no noticeable change'].includes(r.effect));}
function supports(rs,n){return rs.filter(r=>r[n]==='easing'&&r.pain==='none'&&r.secondMotor==='sample'&&['sustained','water relief'].includes(r.effect));}
function distinct(rs){return new Set(rs.map(r=>r.sourceTarget)).size;}
export function createDeferredOwnGoalMemory(scope,attestFormation,attestObservation){
 if(!scopeValid(scope)||typeof attestFormation!=='function'||typeof attestObservation!=='function')throw new TypeError('invalid private deferred purpose scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));let goals=new Map(),last=-1,closed=false;
 function form(evidence,bodyRecords){
  if(closed||!Array.isArray(bodyRecords))return null;
  const r=attestFormation(s.actor,evidence);
  if(!same(s,r)||!['target','cue','source','sourceCue','motor','techniqueId'].every(k=>str(r[k]))||!stamp(r.event)||r.event===0||!stamp(r.t)||r.t<last||!time(r.at)||!time(r.startedAt)||r.startedAt>r.at||!Number.isFinite(r.paid)||r.paid<=0||r.held!==true||r.nextMotor!=='sample'||!Array.isArray(r.needs)||!r.needs.every(n=>needsSet.has(n))||goals.has(r.target))return null;
  const rs=prior(s,bodyRecords,r.cue,r.at).filter(x=>x.outputTarget!==r.target);if(adverse(rs))return null;
  const support=[...new Set(r.needs)].flatMap(n=>{const x=supports(rs,n);return distinct(x)>=R.minDistinctSources?[{need:n,events:x.map(z=>({event:z.recognitionEvent,source:z.sourceTarget,at:z.recognizedAt}))}]:[];});
  if(!support.length)return null;
  const row={...s,target:r.target,cue:r.cue,source:r.source,sourceCue:r.sourceCue,motor:r.motor,techniqueId:r.techniqueId,startedAt:r.startedAt,originEvent:r.event,formedTick:r.t,formedAt:r.at,phase:'formed',support,interruptions:[],lastSeenTick:r.t};
  goals.set(r.target,row);last=r.t;if(goals.size>R.limit)goals.delete(goals.keys().next().value);return structuredClone(row);
 }
 // Each decision/completion is an observer-attested own state. An unknown
 // or missing target invalidates this goal rather than assuming continuity.
 function observe(evidence){
  if(closed)return [];
  const x=attestObservation(s.actor,evidence);
  if(!same(s,x)||!stamp(x.t)||x.t<last||!time(x.at)||!Array.isArray(x.held)||!x.held.every(str))return [];
  const changes=[];
  for(const [id,g] of goals){
   if(x.t<=g.formedTick)continue;
   if(!x.held.includes(id)||x.changedTarget===id){goals.delete(id);changes.push({target:id,t:x.t,phase:'retired'});continue;}
   g.lastSeenTick=x.t;
   if(x.paid===true&&care.has(x.need)&&stamp(x.event)&&x.event>g.originEvent&&x.at>=g.formedAt&&!g.interruptions.some(y=>y.event===x.event)){
    const p={need:x.need,event:x.event,t:x.t,at:x.at};g.interruptions.push(p);if(g.interruptions.length>R.limit)g.interruptions.shift();g.phase='suspended';changes.push({target:id,t:x.t,phase:'suspended',interruption:p});
   }
  }
  last=x.t;return changes;
 }
 function query(q,bodyRecords,ownOnlyEligible,ownOutcomes=[]){
  const no=reason=>({reason,authority:false});
  if(closed||!same(s,q)||!stamp(q.t)||!time(q.at)||!Array.isArray(q.held)||!q.held.every(str)||!Array.isArray(bodyRecords)||!Array.isArray(ownOutcomes)||ownOnlyEligible!==false)return no('scope-or-own-priority');
  if(q.nativeRunActive!==false||!bodyAllows(q.body,q.lifecycle))return no('native-run-or-body-veto');
  const tr=q.trace;if(!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2)return no('priority-menu');
  const currentNeeds=needs(q.body),base=tr.choices[0],choices=[];
  if(!['inspect_object','pull','grasp','strike'].includes(base.action?.type)||!Number.isFinite(base.score))return no('not-optional-contact');
  const incumbent=q.objects?.find(o=>o.id===base.action.targetId);
  if(incumbent?.cue&&ownOutcomes.some(r=>same(s,r)&&r.at<q.at&&r.cue===incumbent.cue&&r.motor===base.action.type&&['material-detached','custody-acquired'].includes(r.effect)))return no('preserve-known-own-success');
  for(const g of goals.values()){
   if(g.phase!=='suspended'||g.lastSeenTick>=q.t||!q.held.includes(g.target)||g.formedTick>=q.t||!g.interruptions.some(x=>x.t<q.t)||base.action.type==='sample'&&base.action.targetId===g.target)continue;
   const sensed=q.objects?.filter(o=>o.id===g.target&&o.cue===g.cue);
   if(sensed?.length!==1)continue;
   const rs=prior(s,bodyRecords,g.cue,q.at).filter(x=>x.outputTarget!==g.target);if(adverse(rs))continue;
   const supported=g.support.filter(p=>currentNeeds.includes(p.need)&&distinct(supports(rs,p.need).filter(r=>p.events.some(e=>e.event===r.recognitionEvent&&e.source===r.sourceTarget&&e.at===r.recognizedAt)))>=R.minDistinctSources);
   if(!supported.length)continue;
   for(let i=1;i<tr.choices.length;i++){const c=tr.choices[i],gap=base.score-c.score;if(i===tr.sequence||i===tr.freeHand||c.action?.type!=='sample'||c.action.targetId!==g.target||!(gap>0&&gap<R.nearTie))continue;choices.push({index:i,gap,choice:structuredClone(c),goal:structuredClone(g),support:structuredClone(supported)});}
  }
  choices.sort((a,b)=>a.gap-b.gap||a.index-b.index);
  return choices.length?{reason:'eligible-deferred-purpose',authority:false,base:structuredClone(base),...choices[0]}:no('no-supported-native-resumption');
 }
 return Object.freeze({form,observe,query,inspect:()=>structuredClone([...goals.values()]),close(){closed=true;goals.clear();}});
}
