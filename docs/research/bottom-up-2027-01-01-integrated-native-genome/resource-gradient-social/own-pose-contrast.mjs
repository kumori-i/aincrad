// General own experiential pose contrast. A category requires at least two
// distinct own examples and a differently observed own category with at least
// two examples, not a prescribed positive/negative pair. Open-set abstention
// keeps unfamiliar or ambiguous visible motion unknown.
import {EXPRESSION_RULES,poseNorm} from './expression-pose.mjs';
export const OWN_POSE_CONTRAST_RULES=Object.freeze({minDelta:EXPRESSION_RULES.minDelta,minCosine:EXPRESSION_RULES.minCosine,minMargin:EXPRESSION_RULES.minMargin,limit:EXPRESSION_RULES.limit,minExamples:2,minContrast:2});
const R=OWN_POSE_CONTRAST_RULES,unit=v=>{const n=poseNorm(v);return n>=R.minDelta?v.map(x=>x/n):null},cos=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),str=x=>typeof x==='string'&&x.length>0&&x.length<=512;
const keys=['actor','session','epoch','scene'],same=(s,r)=>r&&keys.every(k=>s[k]===r[k]);
export function createOwnPoseContrast(scope,attestOwn){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||typeof attestOwn!=='function')throw new TypeError('invalid own pose scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));let rows=[],last=-1,closed=false;
 function remember(evidence){
  if(closed)return null;const r=attestOwn(s.actor,evidence),v=unit(r?.delta);
  if(!same(s,r)||!v||!str(r.category)||!str(r.identity)||!Number.isFinite(r.at)||r.at<0||r.at<last||rows.some(x=>x.identity===r.identity&&x.category===r.category))return null;
  const z={...s,category:r.category,identity:r.identity,at:r.at,unit:v};rows.push(z);last=r.at;if(rows.length>R.limit)rows.shift();return structuredClone(z);
 }
 function interpret(q){
  const no=reason=>({reason,guaranteed:false});
  if(closed||!same(s,q)||!str(q.peer)||q.peer===s.actor||!Number.isFinite(q.at)||q.at<0)return no('scope-or-peer');
  const v=unit(q.delta);if(!v)return no('no-visible-change');
  const previous=rows.filter(r=>r.at<q.at),classes=[...new Set(previous.map(r=>r.category))].map(category=>{
   const rs=previous.filter(r=>r.category===category),rank=rs.map(r=>({r,similarity:cos(v,r.unit)})).sort((a,b)=>b.similarity-a.similarity),z=rank[0];
   return {category,examples:new Set(rs.map(r=>r.identity)).size,similarity:z.similarity,ownIdentity:z.r.identity,ownAt:z.r.at};}).sort((a,b)=>b.similarity-a.similarity);
  if(classes.length<2)return {...no('insufficient-own-contrast'),classes};
  const best=classes[0],next=classes[1],gap=best.similarity-next.similarity;
  if(best.examples<R.minExamples||!classes.slice(1).some(x=>x.examples>=R.minContrast))return {...no('insufficient-own-contrast'),classes};
  if(best.similarity<R.minCosine||gap<R.minMargin)return {...no('ambiguous-or-low-match'),classes};
  return {reason:'tentative-own-pose-match',category:best.category,similarity:best.similarity,margin:gap,ownIdentity:best.ownIdentity,ownAt:best.ownAt,ownExamples:best.examples,guaranteed:false};
 }
 return Object.freeze({remember,interpret,inspect:()=>structuredClone(rows),close(){closed=true;rows=[];}});
}
