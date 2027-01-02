// Compose private conditional source/output and custody evidence into paid
// effort estimates for an existing, bodily relevant possession candidate.
// No action template or hidden knowledge; future visibility/admission and
// bodily effects are explicitly conditional.
export const POSSESSION_PLAN_RULES=Object.freeze({nearTie:1.5,minBodyTargets:2,maxOptions:64});
const R=POSSESSION_PLAN_RULES,K=['actor','session','epoch','scene'],match=(s,e)=>e&&K.every(k=>s[k]===e[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,f=Number.isFinite,no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
const band=x=>x?.authority===false&&x.reason==='own-operation-cost-estimate'&&Array.isArray(x.empiricalResidualBand)&&x.empiricalResidualBand.length===2&&x.empiricalResidualBand.every(f)&&x.empiricalResidualBand[0]>=0&&x.empiricalResidualBand[1]>=x.empiricalResidualBand[0]?x.empiricalResidualBand:null;
export function conditionalPossessionPlans(s,{at,options,sourceStates,appearance,costs,custodies,bodyEvidence,needs,bodySafe,protectedRank}={}){
 if(!s||!['actor','session','scene'].every(k=>str(s[k]))||!Number.isSafeInteger(s.epoch)||s.epoch<0||!f(at)||at<0||!Array.isArray(options)||!options.length||options.length>R.maxOptions||![sourceStates,appearance,costs,custodies].every(x=>Array.isArray(x)&&x.length===options.length)||!Array.isArray(bodyEvidence)||!Array.isArray(needs)||!needs.every(str)||typeof bodySafe!=='boolean'||typeof protectedRank!=='boolean')return no('invalid-menu',{plans:[]});
 const plans=[];
 for(let i=0;i<options.length;i++){
  const o=options[i],state=sourceStates[i],a=appearance[i],b=band(costs[i]);if(!o||!str(o.target)||!str(o.cue)||!str(o.motor)||!f(o.score)||o.admissible!==true||!state||state.authority!==false||state.reason!=='tentative-own-source-state'||!['held','loose'].includes(state.conditionalState)||!b||a?.authority!==false||!str(a.top))continue;
  const previous=bodyEvidence.filter(r=>match(s,r)&&r.outputCue===a.top&&f(r.recognizedAt)&&r.recognizedAt<at);
  const adverse=previous.some(r=>r.effect==='discomfort'||r.pain!=='none');
  const relevant=needs.flatMap(need=>{const rs=previous.filter(r=>r.effect==='sustained'&&r.pain==='none'&&r[need]==='easing'&&str(r.outputTarget));return new Set(rs.map(r=>r.outputTarget)).size>=R.minBodyTargets?[{need,events:rs.map(r=>r.recognitionEvent)}]:[]});
  const direct=state.conditionalState==='held';
  const cs=(Array.isArray(custodies[i]?.options)?custodies[i].options:[]).filter(c=>c?.distinct>=2&&str(c.motor)&&Array.isArray(c.events)&&band(c.cost));
  if(!direct&&!cs.length)continue;
  // Current source operation reaches held state, or would still require an
  // existing future native custody operation if its output is visible,
  // reachable, free/not contended, and the body permits that action.
  const suffix=direct?null:cs.slice().sort((x,y)=>band(x.cost)[1]-band(y.cost)[1]||x.motor.localeCompare(y.motor))[0];
  const total=direct?b:[b[0]+band(suffix.cost)[0],b[1]+band(suffix.cost)[1]];
  plans.push({index:i,target:o.target,sourceCue:o.cue,detail:o.detail,motor:o.motor,outputCue:a.top,outputState:state.conditionalState,sourceEvidence:state.events,sourceLevel:state.level,unambiguousState:state.supported===true&&state.state===state.conditionalState,sourceVotes:state.votes,firstBand:b,suffix:suffix&&{motor:suffix.motor,events:suffix.events,band:band(suffix.cost),distinct:suffix.distinct,unchangedDistinct:suffix.unchangedDistinct},totalPaidBand:total,firstWorkOnly:direct,bodyRelevance:relevant,adverse,conditional:true,availability:direct?'conditional-on-paid-source-outcome':'conditional-on-source-outcome-and-future-visible-admitted-custody'});
 }
 if(!bodySafe||protectedRank)return no('native-priority',{plans});
 const base=plans.find(p=>p.index===0);
 if(!base||!base.bodyRelevance.length||base.adverse||!base.unambiguousState||base.suffix&&base.suffix.unchangedDistinct!==0)return no('no-supported-current-possession-purpose',{plans});
 const changes=plans.filter(p=>p.index!==0&&p.target===base.target&&p.sourceCue===base.sourceCue&&p.detail===base.detail&&p.outputCue===base.outputCue&&p.motor!==base.motor&&p.outputState!==base.outputState&&p.bodyRelevance.some(x=>base.bodyRelevance.some(y=>x.need===y.need))&&!p.adverse&&p.unambiguousState&&(!p.suffix||p.suffix.unchangedDistinct===0)&&options[0].score>options[p.index].score&&options[0].score-options[p.index].score<R.nearTie&&p.totalPaidBand[1]<base.totalPaidBand[0]);
 changes.sort((a,b)=>a.totalPaidBand[1]-b.totalPaidBand[1]||a.index-b.index);
 return changes.length?no('eligible-conditional-possession-comparison',{index:changes[0].index,base,chosen:changes[0],plans}):no('no-supported-cheaper-possession-chain',{plans});
}
// A presently understood bodily consequence can form a new, tentative goal
// without an externally assigned task. Preserve a native action on an
// already personally relevant material or known prior procedure. The only
// available alternatives are the currently offered near-tie source actions.
export function proposeConditionalPossessionGoal(s,args,{knownBase=false}={}){
 const r=conditionalPossessionPlans(s,args);
 if(r.reason==='invalid-menu'||r.reason==='native-priority')return no(r.reason,{plans:r.plans??[]});
 if(typeof knownBase!=='boolean')return no('invalid-known-base',{plans:r.plans});
 const b=args.options[0];if(knownBase||!b||!str(b.cue)||!b.admissible)return no('preserve-known-or-unavailable-base',{plans:r.plans});
 if(r.plans.some(p=>p.index===0&&p.bodyRelevance.length&&!p.adverse))return no('ordinary-already-pursues-possession',{plans:r.plans});
 const directBody=args.bodyEvidence.filter(x=>match(s,x)&&x.recognizedAt<args.at&&x.outputCue===b.cue&&x.effect==='sustained'&&x.pain==='none'&&args.needs.some(k=>x[k]==='easing'));
 if(new Set(directBody.map(x=>x.outputTarget)).size>=R.minBodyTargets)return no('preserve-current-relevant-material',{plans:r.plans});
 const eligible=r.plans.filter(p=>p.index>0&&p.target!==b.target&&p.bodyRelevance.length&&!p.adverse&&p.unambiguousState&&(!p.suffix||p.suffix.unchangedDistinct===0)&&b.score>args.options[p.index].score&&b.score-args.options[p.index].score<R.nearTie);
 // Keep native order unless separate paid bands justify comparing the
 // same physical purpose on the same visible source.
 if(!eligible.length)return no('no-new-supported-possession-purpose',{plans:r.plans});
 eligible.sort((x,y)=>x.index-y.index);let chosen=eligible[0];for(const x of eligible.slice(1))if(x.target===chosen.target&&x.outputCue===chosen.outputCue&&x.totalPaidBand[1]<chosen.totalPaidBand[0])chosen=x;
 return no('eligible-new-possession-purpose',{index:chosen.index,chosen,plans:r.plans});
}
