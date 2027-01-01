// Inherited world-neutral comparison of distinct firsthand experience.
// Host supplies a verified current candidate set and an observable
// consequence category. This module grants no action authority and
// has no concept of food, game controls, object classes or rewards.
export const OWN_EVIDENCE_DOMINANCE_RULES=Object.freeze({minDistinct:2});
const K=['actor','session','epoch','scene'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,no=reason=>({reason,authority:false});
export function compareOwnEvidence(scope,q,originalMotor,alternatives,records,attestCandidate,attestOwn,categorize){
 if(!valid(scope)||!q||!K.every(k=>q[k]===scope[k])||!str(q.target)||!str(q.cue)||!Number.isFinite(q.at)||!str(originalMotor)||!Array.isArray(alternatives)||!Array.isArray(records)||typeof attestCandidate!=='function'||typeof attestOwn!=='function'||typeof categorize!=='function')return no('invalid');
 if(new Set(alternatives.map(c=>c?.index)).size!==alternatives.length)return no('ambiguous-candidate');
 const summary=motor=>{
  const relevant=records.filter(r=>r&&K.every(k=>r[k]===scope[k])&&r.cue===q.cue&&r.motor===motor&&r.target!==q.target&&r.at<q.at);
  const events=new Set();let allPositive=true,allNegative=true;
  for(const r of relevant){
   if(!str(r.target)||!Number.isSafeInteger(r.event)||r.event<0||!Number.isSafeInteger(r.sequence)||r.sequence<1||!(Number.isFinite(r.paid)&&r.paid>0)||!Number.isFinite(r.at)||!Number.isFinite(r.startedAt)||r.startedAt>=r.at||events.has(r.event)||!same(attestOwn(scope,r),r))return null;
   events.add(r.event);const effect=categorize(r.effect);allPositive &&= effect==='observed-change';allNegative &&= effect==='observed-no-change';
  }
  return {distinct:new Set(relevant.map(r=>r.target)).size,allPositive:relevant.length>0&&allPositive,allNegative:relevant.length>0&&allNegative,evidence:structuredClone(relevant)};
 };
 const prior=summary(originalMotor),min=OWN_EVIDENCE_DOMINANCE_RULES.minDistinct;
 if(!prior||prior.distinct<min||!prior.allNegative)return no('no-consistent-prior-no-change');
 const supported=[];
 for(const option of alternatives){
  if(!option||!Number.isSafeInteger(option.index)||option.index<1||!str(option.motor)||option.motor===originalMotor||!Number.isFinite(option.score)||!same(attestCandidate(scope,option),option))continue;
  const effects=summary(option.motor);if(effects&&effects.distinct>=min&&effects.allPositive)supported.push({option,effects});
 }
 supported.sort((a,b)=>b.effects.distinct-a.effects.distinct||b.option.score-a.option.score||a.option.index-b.option.index);
 return supported.length?{reason:'eligible',authority:false,prior,best:structuredClone(supported[0])}:no('no-dominating-own-effect');
}
