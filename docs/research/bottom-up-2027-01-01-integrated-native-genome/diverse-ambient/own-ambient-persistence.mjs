// Runtime-only persistence appraisal. The ability to keep testing an
// individually remembered beneficial context is not a fixed action count.
// Use only attested own recent paid bodily change and current care gates;
// absent, contradictory, interrupted, or stale evidence is not a reward.
import {learnedAmbientStay} from './learned-ambient-intention.mjs';
export const AMBIENT_PERSISTENCE_RULES=Object.freeze({recentLimit:8,maximumReceiptGap:8,epsilon:1e-9});
const keys=['actor','session','epoch','scene'],scoped=(a,b)=>a&&b&&keys.every(k=>a[k]===b[k]),time=x=>Number.isFinite(x)&&x>=0,no=(reason,more={})=>({reason,authority:false,...more});
export function assessOwnAmbientPersistence(frame,goal,rules=AMBIENT_PERSISTENCE_RULES){
 if(!frame||!goal||goal.retired||!scoped(frame,goal)||!scoped(frame,goal.arrival)||!time(goal.arrival.endedAt)||goal.arrival.endedAt!==goal.arrivedAt||!Number.isSafeInteger(goal.arrival.event)||goal.arrival.event<=0||!time(goal.arrival.paid)||goal.arrival.paid<=0||
    rules!==AMBIENT_PERSISTENCE_RULES)return no('scope-or-arrival');
 const base=learnedAmbientStay(frame,goal,{maxWaits:Number.MAX_SAFE_INTEGER});
 if(base.reason!=='eligible')return base;
 if(!Array.isArray(goal.paidWaits)||goal.paidWaits.length>rules.recentLimit||goal.paidWaits.length!==Math.min(goal.waits,rules.recentLimit))return no('missing-private-paid-evidence');
 if(goal.waits===0)return {...base,regulation:{kind:'initial-bounded-test',rate:null,distinctPaid:0,expectedEasing:null}};
 let priorEvent=goal.arrival.event,priorEnd=goal.arrival.endedAt,paid=0,easing=0;
 for(let i=0;i<goal.paidWaits.length;i++){
  const r=goal.paidWaits[i],strains=[r?.startingStrain,r?.endingStrain];
  if(!scoped(frame,r)||r.action!=='wait'||r.code!=='WAITED'||r.originCue!==goal.cue.id||r.mode!==goal.mode||!Number.isSafeInteger(r.event)||r.event<=priorEvent||
     !time(r.startedAt)||!time(r.endedAt)||r.startedAt<priorEnd||r.endedAt<=r.startedAt||r.endedAt>=frame.at||!time(r.paid)||r.paid<=0||r.paid>r.endedAt-r.startedAt+1e-7||
     !strains.every(time)||r.startingStrain-r.endingStrain<=rules.epsilon||i>0&&r.startedAt-priorEnd>rules.maximumReceiptGap||
     i===0&&goal.waits<=rules.recentLimit&&r.startedAt-priorEnd>rules.maximumReceiptGap)return no('invalid-or-non-easing-receipt');
  priorEvent=r.event;priorEnd=r.endedAt;paid+=r.paid;easing+=r.startingStrain-r.endingStrain;
 }
 const last=goal.paidWaits.at(-1),r0=goal.lastPaidWait;
 if(!r0||r0.event!==last.event||r0.endedAt!==last.endedAt||r0.startingStrain!==last.startingStrain||r0.endingStrain!==last.endingStrain||
    frame.at-last.endedAt>rules.maximumReceiptGap||frame.strain>last.endingStrain+rules.epsilon)return no('continuity-or-current-regression');
 const rate=easing/paid;
 if(!(rate>rules.epsilon))return no('no-measured-easing');
 return {...base,regulation:{kind:'continue-from-own-paid-easing',rate,distinctPaid:goal.paidWaits.length,expectedEasing:rate*last.paid}};
}
