import {routeOpportunity,same,distance} from './route-proof.mjs';
// The learner has no destination generator, no species lookup and no task
// reward. It can only reconsider a near-tied native voluntary object approach.
export function routeRank(entry,reach,cap=1.5){
 const {trace,view,body,lifecycle,scope}=entry??{};
 if(!trace||!view||!body||lifecycle!=='AWAKE'||scope?.actor!==view.actor||scope.epoch!==view.epoch||typeof scope.session!=='string'||!Number.isFinite(entry.at)||entry.at!==view.elapsed)return null;
 if(['urgent','unconscious','recovering','distressed'].includes(body.overall)||['dry mouth','thirsty','parched','desperate thirst'].includes(body.thirst)||['ravenous','faint with hunger'].includes(body.hunger)||['winded','exhausted'].includes(body.stamina)||['weary','exhausted'].includes(body.fatigue)||['sleepy','struggling to stay awake','groggy'].includes(body.sleepiness)||body.sleep!=='awake'||body.energy==='depleted'||body.pain==='severe'||['overheated','shivering'].includes(body.thermal)||body.thermal?.startsWith('dangerously'))return null;
 if(trace.selected!==0||trace.sequence===0||trace.freeHand===0||!Array.isArray(trace.choices)||trace.choices.length<2)return null;
 const base=trace.choices[0],origin=base.origin;
 if(!origin||base.action?.type!=='move'||!Number.isFinite(base.score))return null;
 const b=routeOpportunity(entry,base,reach);
 // The comparator must be an actual stationary closing approach, not an
 // impossible action, stale source, nonprogress route or already supported choice.
 if(!['no-own-matching-experience','previously-tried','no-nonempty-cue'].includes(b.reason))return null;
 for(let i=1;i<trace.choices.length;i++){
  const c=trace.choices[i],gap=base.score-c.score;
  if(!(gap>0&&gap<cap)||i===trace.sequence||i===trace.freeHand||!c.origin||c.origin.objectId===origin.objectId||same(c.action,base.action))continue;
  const r=routeOpportunity(entry,c,reach);
  if(r.reason==='qualifying'&&r.evidence.session===scope.session)return {index:i,gap,base,choice:c,evidence:r.evidence,progress:r.progress,left:r.left};
 }
 return null;
}
