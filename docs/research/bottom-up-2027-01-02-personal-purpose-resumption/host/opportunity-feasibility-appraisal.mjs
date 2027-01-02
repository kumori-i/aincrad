// Compose already learned personal body effects and observed motor readiness.
// This is a read-only appraisal of a possible purpose, not a dispatcher,
// fixed utility or a claim that an unoffered action is physically impossible.
import {appraiseBodyPaths} from './body-relevance.mjs';
const str=x=>typeof x==='string'&&x.length>0&&x.length<=512;
const no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function appraiseOpportunityFeasibility(scope,q,readiness,bodyMemory){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k])&&scope[k]===q?.[k])||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||q.epoch!==scope.epoch||!Number.isSafeInteger(q.t)||q.t<0||!Number.isFinite(q.at)||q.at<0||!['target','cue','motor','context'].every(k=>str(q[k]))||!q.body||typeof q.present!=='boolean'||typeof q.reachable!=='boolean'||typeof q.offered!=='boolean'||typeof q.bodySafe!=='boolean'||typeof q.protectedRank!=='boolean'||typeof readiness?.predict!=='function'||typeof bodyMemory?.expect!=='function')return no('invalid-context');
 if(!q.present||!q.reachable)return no('current-opportunity-unknown');
 const r=readiness.predict({...scope,t:q.t,target:q.target,cue:q.cue,motor:q.motor,context:q.context}),e=bodyMemory.expect({...scope,at:q.at,sourceTarget:q.target,sourceCue:q.cue,firstMotor:q.motor});
 if(!r||!e||r.contextGuaranteed!==false||e.guaranteed!==false)return no('unverified-personal-model');
 const purpose=appraiseBodyPaths(e,q.body),axes=[];
 for(const p of e.paths??[])for(const [need,v] of Object.entries(p.effects??{})){
  if(v.reason==='conditional-relief'&&new Set(v.supports?.map(x=>x.sourceTarget)).size>=2&&!axes.includes(need))axes.push(need);
 }
 const availability=q.offered?'offered-now':r.tentative===0?'learned-currently-unoffered':'unoffered-cause-uncertain';
 const disagreement=q.offered&&r.tentative===0||!q.offered&&r.tentative===1;
 const data={purpose,potentialReliefAxes:axes,availability,readiness:structuredClone(r),expectation:structuredClone(e),disagreement,guaranteed:false};
 if(!q.bodySafe||q.protectedRank)return no('preserve-native-care-or-rank',data);
 if(purpose.adverse)return no('own-observed-adverse',data);
 if(!purpose.eligible)return no(axes.length?'learned-benefit-not-currently-needed':'insufficient-personal-bodily-support',data);
 if(!q.offered)return no(r.tentative===0?'learned-relevant-operation-not-currently-offered':'relevant-operation-currently-unoffered',data);
 return no('current-optional-purpose-supported',data);
}
