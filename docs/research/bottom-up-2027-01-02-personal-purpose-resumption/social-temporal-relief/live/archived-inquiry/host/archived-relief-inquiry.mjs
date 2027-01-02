// Durable observation may direct ordinary information-seeking after a
// transient intention would have expired. Matching cue is not a promised
// bodily effect. The body host supplies existing feasible information
// options, never a forced target or action. No authority to dispatch.
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,same=(s,x)=>x&&K.every(k=>s[k]===x[k]),finite=Number.isFinite,stamp=x=>Number.isSafeInteger(x)&&x>=0,point=x=>finite(x?.x)&&finite(x?.y),cue=o=>o?.appearance&&['shape','color','texture'].every(k=>str(o.appearance[k]))?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),no=(reason,extra={})=>({reason,authority:false,index:0,...extra});
export const ARCHIVED_RELIEF_INQUIRY_RULES=Object.freeze({minimumOldSeconds:180,maximumScoreGap:1.5,maxOptions:64});
export function appraiseArchivedReliefInquiry(scope,q,archive){
 const R=ARCHIVED_RELIEF_INQUIRY_RULES;
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!stamp(scope.epoch)||!same(scope,q)||!finite(q.at)||q.at<0||q.bodySafe!==true||q.protectedRank!==false||!str(q.informationMotor)||!finite(q.reach)||q.reach<=0||!Array.isArray(q.choices)||q.choices.length>R.maxOptions||!Array.isArray(q.view?.objects)||!Array.isArray(q.view?.inventory)||q.view.actor!==scope.actor||q.view.epoch!==scope.epoch||q.view.scene!==scope.scene||!point(q.view.position)||!Array.isArray(q.priorTargets)||!Array.isArray(q.currentNeeds)||!q.currentNeeds.length||!q.currentNeeds.every(str)||typeof archive?.recall!=='function')return no('preserve-native-care-or-invalid-context');
 if(q.sequence===0||q.freeHand===0)return no('preserve-protected-option');
 const b=q.choices[0];if(!b?.action||b.action.type!==q.informationMotor||!str(b.action.targetId)||!finite(b.score))return no('no-comparable-existing-information-option');
 function visible(id){const o=q.view.objects.filter(x=>x.id===id&&x.scene===scope.scene);return o.length===1&&!q.view.inventory.includes(id)&&cue(o[0])&&o[0].motion==='still'&&finite(o[0].count)&&o[0].count>0&&point(o[0].position)&&dist(o[0].position,q.view.position)<=q.reach?o[0]:null;}
 const base=visible(b.action.targetId);if(!base)return no('no-current-visible-incumbent');
 function recall(o){return archive.recall({...scope,at:q.at,target:o.id,cue:cue(o),kind:'visible-relief-source',present:true});}
 const incumbent=recall(base);if(incumbent.reason==='tentative-recalled-hypothesis'&&incumbent.possible.some(x=>q.currentNeeds.includes(x)))return no('native-already-investigates-related-cue');
 const options=[];
 for(let i=1;i<q.choices.length;i++){
  const c=q.choices[i],o=visible(c?.action?.targetId);
  if(!o||i===q.sequence||i===q.freeHand||o.id===base.id||c.action.type!==q.informationMotor||!finite(c.score)||b.score-c.score<0||b.score-c.score>R.maximumScoreGap||q.priorTargets.includes(o.id))continue;
  const r=recall(o);
  if(r.reason!=='tentative-recalled-hypothesis'||r.authority!==false||r.guaranteed!==false||r.provenance!=='observed-hypothesis-not-own-effect'||r.newestSeconds<=R.minimumOldSeconds||r.level==='same-previously-observed-identity'||!r.possible.some(x=>q.currentNeeds.includes(x)))continue;
  options.push({index:i,choice:structuredClone(c),gap:b.score-c.score,recall:r});
 }
 if(!options.length)return no('no-existing-old-hypothesis-inquiry-option');
 options.sort((a,b)=>b.recall.distinctSources.length-a.recall.distinctSources.length||a.gap-b.gap||a.index-b.index);
 return no('eligible-archived-relief-inquiry',{...options[0],base:structuredClone(b)});
}
