// Goal formation from a visible peer source relation and the individual's
// own earlier bodily effects. It states a desired observable consequence,
// not a motor recipe, task reward, or an authority to act.
export const OBSERVED_SOURCE_GOAL_RULES=Object.freeze({minDistinctOwnEffects:2,maxAgeSeconds:60});
const R=OBSERVED_SOURCE_GOAL_RULES,K=['actor','session','epoch','scene'],match=(s,x)=>x&&K.every(k=>s[k]===x[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite,no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function formTentativeObservedSourceGoal(scope,q,observation,ownEffects){
 if(!match(scope,q)||!match(scope,observation)||!str(q.source)||!str(q.sourceCue)||!(q.detail===null||str(q.detail))||!finite(q.at)||typeof q.present!=='boolean'||typeof q.knownOwnSource!=='boolean'||typeof q.protectedOwnGoal!=='boolean'||!Array.isArray(q.needs)||!q.needs.every(str)||!Array.isArray(ownEffects))return no('invalid-current-need');
 if(!q.present||q.protectedOwnGoal||q.knownOwnSource)return no('preserve-current-own-knowledge');
 if(!q.needs.length)return no('no-current-need');
 if(!str(observation.event)||!str(observation.peer)||observation.peer===scope.actor||!str(observation.source)||!str(observation.sourceCue)||!str(observation.outputCue)||observation.sourceCue!==q.sourceCue||observation.detail!==q.detail||!finite(observation.at)||observation.at>=q.at||q.at-observation.at>R.maxAgeSeconds||observation.continuous!==true||observation.provenance!=='visible-cochange-not-own-experience')return no('no-currently-relevant-observed-source');
 if(observation.source!==q.source&&q.detail===null)return no('unknown-similar-source-detail');
 const effects=ownEffects.filter(e=>match(scope,e)&&e.cue===observation.outputCue&&e.target!==observation.output&&str(e.target)&&str(e.event)&&finite(e.at)&&e.at<q.at);
 if(effects.some(e=>e.adverse===true))return no('own-adverse-effect');
 const support=[];for(const need of [...new Set(q.needs)]){const unique=new Map();for(const e of effects.filter(e=>e.adverse===false&&Array.isArray(e.eases)&&e.eases.includes(need)))unique.set(e.target,e);if(unique.size>=R.minDistinctOwnEffects)support.push({need,events:[...unique.values()].map(x=>x.event),count:unique.size});}
 if(!support.length)return no('insufficient-own-bodily-evidence');
 const goal={...scope,source:q.source,sourceCue:q.sourceCue,detail:q.detail,expectedOutputCue:observation.outputCue,observedEvent:observation.event,formedAt:q.at,support,provenance:'observed-source-plus-own-relevance',authority:false,uncertain:true};
 return no('tentative-observed-source-goal',{goal});
}
export function queryTentativeObservedSourceGoal(scope,goal,q){
 if(!match(scope,goal)||!match(scope,q)||!finite(q.at)||q.at<goal.formedAt||q.at-goal.formedAt>R.maxAgeSeconds||!Array.isArray(q.needs)||!q.needs.every(str))return no('scope-or-expired');
 if(q.present!==true||q.source!==goal.source||q.sourceCue!==goal.sourceCue||q.detail!==goal.detail||q.protectedOwnGoal===true||q.knownOwnSource===true)return no('source-or-own-goal-changed');
 const support=goal.support.filter(x=>q.needs.includes(x.need));return support.length?no('retained-tentative-observed-source-goal',{goal:{...goal,support}}):no('need-resolved');
}
