// Generic own contextual anticipation of an observed binary property.
// Outcome is a certified observation, not a task reward or moral label.
const str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite;
const scopeOk=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0;
const same=(s,q)=>q&&['actor','session','scene','epoch'].every(k=>s[k]===q[k]);
export const AGENCY_EXPECTATION_RULES=Object.freeze({limit:64,contextPriorMass:3});
export function createAgencyExpectation(scope,dimensions,attest){
 if(!scopeOk(scope)||!Array.isArray(dimensions)||!dimensions.length||dimensions.length>16||new Set(dimensions).size!==dimensions.length||!dimensions.every(str)||typeof attest!=='function')throw TypeError('Invalid own predictor ports');
 const s=Object.freeze({...scope}),dims=[...dimensions],validContext=c=>c&&dims.every(k=>str(c[k]));let records=[],lastEnd=-Infinity,closed=false;
 function receive(evidence){
  if(closed)return null;
  const r=attest(s.actor,evidence);
  if(!same(s,r)||!finite(r.begin)||!finite(r.end)||r.end<=r.begin||r.begin<lastEnd||!validContext(r.context)||typeof r.discrepancy!=='boolean')return null;
  const clean={...s,begin:r.begin,end:r.end,context:Object.fromEntries(dims.map(k=>[k,r.context[k]])),discrepancy:r.discrepancy};
  records.push(clean);if(records.length>AGENCY_EXPECTATION_RULES.limit)records.shift();lastEnd=r.end;return structuredClone(clean);
 }
 function predict(q){
  if(closed||!same(s,q)||!finite(q.at)||!validContext(q.context))return null;
  const prior=records.filter(r=>r.end<q.at),success=prior.filter(r=>r.discrepancy).length,global=(success+1)/(prior.length+2);
  const matches=dims.map(d=>{const rs=prior.filter(r=>r.context[d]===q.context[d]);return {dimension:d,value:q.context[d],n:rs.length,positive:rs.filter(r=>r.discrepancy).length};}).filter(x=>x.n>0)
   .map(x=>({...x,probability:(x.positive+AGENCY_EXPECTATION_RULES.contextPriorMass*global)/(x.n+AGENCY_EXPECTATION_RULES.contextPriorMass)}));
  const contextual=(global+matches.reduce((sum,x)=>sum+x.probability,0))/(matches.length+1);
  return {n:prior.length,global,contextual,matches,guaranteed:false};
 }
 return Object.freeze({receive,predict,inspect:()=>structuredClone(records),close(){closed=true;records=[];}});
}
