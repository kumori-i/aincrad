// Experiential numeric pose association from own earlier evidence only.
import {EXPRESSION_RULES as R,poseNorm} from './expression-pose.mjs';
const unit=v=>{const n=poseNorm(v);return n>=R.minDelta?v.map(x=>x/n):null},cos=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const str=x=>typeof x==='string'&&x.length>0;
export function createExpressionAssociation(scope,attestOwn){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||typeof attestOwn!=='function')throw TypeError('Invalid private association scope');
 const s=Object.freeze({...scope});let examples=[],lastAt=-Infinity,closed=false;
 const own=r=>r&&['actor','session','epoch','scene'].every(k=>r[k]===s[k]);
 function remember(evidence){
  if(closed)return null;
  const r=attestOwn(s.actor,evidence),v=unit(r?.delta);
  if(!own(r)||!v||!Number.isFinite(r.at)||r.at<lastAt||!str(r.identity)||!['bodilyRelief','bodilyConcern','predictionSurprise'].includes(r.category)||examples.some(x=>x.identity===r.identity&&x.category===r.category))return null;
  const row={...s,identity:r.identity,category:r.category,at:r.at,unit:v};examples.push(row);if(examples.length>R.limit)examples.shift();lastAt=r.at;return structuredClone(row);
 }
 function interpret(q){
  if(closed||!own(q)||!str(q.peer)||q.peer===s.actor||!Number.isFinite(q.at))return {reason:'scope-or-peer'};
  const u=unit(q.delta);if(!u)return {reason:'no-visible-change'};
  const earlier=examples.filter(e=>e.at<q.at),relief=earlier.filter(e=>e.category==='bodilyRelief'),concern=earlier.filter(e=>e.category==='bodilyConcern');
  if(relief.length<R.minOwnRelief||concern.length<R.minOwnConcern)return {reason:'insufficient-own-calibration',ownRelief:relief.length,ownConcern:concern.length};
  const classes=[...new Set(earlier.map(x=>x.category))].map(k=>{const rs=earlier.filter(e=>e.category===k).map(e=>({e,similarity:cos(u,e.unit)})).sort((a,b)=>b.similarity-a.similarity);return {category:k,similarity:rs[0].similarity,ownIdentity:rs[0].e.identity,ownAt:rs[0].e.at};}).sort((a,b)=>b.similarity-a.similarity);
  const best=classes[0],next=classes[1],gap=best.similarity-next.similarity;
  if(best.similarity<R.minCosine||gap<R.minMargin)return {reason:'ambiguous-or-low-match',classes};
  return {reason:'tentative-own-pose-match',category:best.category,similarity:best.similarity,margin:gap,ownIdentity:best.ownIdentity,ownAt:best.ownAt,guaranteed:false};
 }
 return Object.freeze({remember,interpret,inspect:()=>structuredClone(examples),close(){closed=true;examples=[];}});
}
