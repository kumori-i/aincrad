// Context-specific warnings regulate curiosity within an unchanged feasible
// survey menu. The native host supplies action feasibility and score.
export const FRONTIER_RULES=Object.freeze({nearTie:1.5});
export function frontierPreference(choices,scope,view,memory){
 if(!scope||!view||scope.actor!==view.actor||scope.epoch!==view.epoch||!Number.isFinite(view.elapsed)||!memory||!Array.isArray(choices)||choices.length<1||choices.some(c=>!Number.isFinite(c.score)||!Number.isFinite(c.target?.x)||!Number.isFinite(c.target?.y)))return {reason:'invalid-or-no-scope'};
 const assessments=choices.map((c,index)=>({index,target:c.target,gap:choices[0].score-c.score,expectation:memory.expect({...scope,scene:view.scene,motor:'move',origin:view.position,target:c.target,at:view.elapsed,sequence:Number.MAX_SAFE_INTEGER})}));
 if(!assessments[0].expectation?.warning)return {reason:'incumbent-not-warned',assessments};
 const alternatives=assessments.slice(1).filter(x=>x.expectation&&!x.expectation.warning&&x.gap>=0&&x.gap<=FRONTIER_RULES.nearTie).sort((a,b)=>a.gap-b.gap||a.index-b.index);
 return alternatives.length?{reason:'eligible',index:alternatives[0].index,assessments}: {reason:'no-unwarned-near-tie',assessments};
}
