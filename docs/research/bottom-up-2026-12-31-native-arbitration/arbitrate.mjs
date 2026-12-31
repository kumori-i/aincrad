// Research-only intervention at the first genuine disagreement.
// A motivational signal opens exploration; a grounded positive expectation
// can select among already available actions. No new action, goal or reward.
import {candidate} from './decision-regulation.mjs';
import {custodyOpportunity} from './custody-opportunity.mjs';
export function arbitrate(entry, pressureRecords, typedRecords, attempts, scope){
 const v=entry?.view;
 if(!v||!scope||scope.actor!==v.actor||scope.epoch!==v.epoch||typeof scope.session!=='string'||!scope.session)return {reason:'scope'};
 const own=r=>r.actor===v.actor&&r.epoch===v.epoch&&r.scene===v.scene&&r.session===scope.session&&Number.isFinite(r.at)&&r.at<entry.at&&Number.isFinite(r.paidSeconds)&&r.paidSeconds>0;
 const p=candidate(entry,pressureRecords.filter(own),attempts);
 const c=custodyOpportunity(entry,typedRecords.filter(own),attempts);
 if(p.reason!=='eligible'||c.reason!=='eligible')return {reason:'not-coeligible'};
 if(p.index===c.index)return {reason:'agreement'};
 const tr=entry.trace,base=tr.choices[0];
 if([p,c].some(x=>x.choice.action.targetId!==base.action.targetId||JSON.stringify(x.choice)!==JSON.stringify(tr.choices[x.index])||!Number.isFinite(x.gap)||x.gap<=0||x.gap>=1.5))return {reason:'menu-mismatch'};
 return {reason:'eligible',pressure:p,experience:c,index:c.index};
}
