// Research-only inherited mechanism: remember the reason for a verified
// physical preparation while evaluating previously blocked, now offered
// operations. No world species table, reward, target assignment or dispatch.
export const PREPARED_INQUIRY_RULES=Object.freeze({maxSeconds:60,maxAttempts:2,minDistinct:2,nearTie:1.5});
const R=PREPARED_INQUIRY_RULES,keys=['actor','session','epoch','scene'],same=(s,r)=>r&&keys.every(k=>s[k]===r[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,int=x=>Number.isSafeInteger(x)&&x>=0,time=x=>Number.isFinite(x)&&x>=0;
const valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&int(s.epoch);
const good=['material-detached','custody-acquired'],bad='observed-nondetachment',validEffect=e=>good.includes(e)||e===bad;
const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
export function formPreparedInquiryGoal(scope,offer,proof,observation){
 if(!valid(scope)||!same(scope,offer?.scope)||!same(scope,proof)||!same(scope,observation)||offer.offer?.reason!=='eligible'||offer.offer.authority!==false||
 !int(offer.t)||!int(proof.completedTick)||!int(observation.t)||!(offer.t<proof.completedTick&&proof.completedTick<observation.t)||
 !time(proof.startedAt)||!time(proof.completedAt)||!time(observation.at)||!(proof.startedAt<proof.completedAt&&proof.completedAt<observation.at&&observation.at-proof.completedAt<=R.maxSeconds)||
 !Number.isFinite(proof.paid)||proof.paid<=0||proof.paid>proof.completedAt-proof.startedAt+1e-8||!int(proof.event)||proof.event===0||
 !str(proof.released)||proof.motor!==offer.offer.choice?.action?.type||proof.released!==offer.offer.choice.action.targetId||
 !equal(offer.actual,offer.offer.choice.action)||proof.verified!==true||!Array.isArray(proof.before)||!Array.isArray(observation.inventory)||
 new Set(proof.before).size!==proof.before.length||new Set(observation.inventory).size!==observation.inventory.length||!proof.before.includes(proof.released)||
 !equal(observation.inventory,proof.before.filter(x=>x!==proof.released))||!equal(proof.before,offer.offer.held?.map(x=>x.id))||
 observation.present!==true||observation.target!==offer.offer.target?.id||observation.cue!==offer.offer.target?.cue||
 observation.needActive!==true||observation.inventory.includes(observation.target)||!str(observation.target)||!str(observation.cue)||!str(observation.need)||
 !Array.isArray(offer.offer.paths))return null;
 const paths=offer.offer.paths.filter(x=>x.index===offer.offer.index&&x.target===proof.released&&x.motor===proof.motor&&
  int(x.after)&&x.after===observation.inventory.length&&int(x.transitionTargets)&&x.transitionTargets>=R.minDistinct&&int(x.readinessMatched)&&x.readinessMatched>=R.minDistinct&&str(x.openedMotor)&&x.openedMotor!==proof.motor);
 if(!paths.length)return null;
 return {...scope,target:observation.target,cue:observation.cue,need:observation.need,formedAt:observation.at,formedTick:observation.t,preparedEvent:proof.event,preparedTick:proof.completedTick,preparedAt:proof.completedAt,released:proof.released,inventory:[...observation.inventory],motors:[...new Set(paths.map(x=>x.openedMotor))],paths:structuredClone(paths),authority:false};
}
export function queryPreparedInquiryGoal(scope,goal,o,menu,attempts,physical,model){
 const no=(reason,extra={})=>({reason,authority:false,...extra});
 if(!valid(scope)||!same(scope,goal)||!same(scope,o)||!time(o.at)||!int(o.t)||!time(goal.formedAt)||!int(goal.formedTick)||!time(goal.preparedAt)||
 o.t<goal.formedTick||o.at<goal.formedAt||o.at-goal.preparedAt>R.maxSeconds||!Array.isArray(goal.motors)||
 !Array.isArray(attempts)||!Array.isArray(physical)||!Array.isArray(menu?.choices)||!menu.choices.length||typeof model?.predict!=='function')return no('scope-or-expired');
 if(o.needActive!==true||o.need!==goal.need||o.present!==true||o.target!==goal.target||o.cue!==goal.cue||!equal(o.inventory,goal.inventory)||o.inventory.includes(goal.target))return no('purpose-or-state-changed');
 if(menu.selected!==0||menu.sequence===0||menu.freeHand===0||menu.choices.some(c=>!Number.isFinite(c?.score)||!str(c.action?.type)))return no('protected-menu');
 if(attempts.some(x=>!same(scope,x)||x.target!==goal.target||!goal.motors.includes(x.motor)||!int(x.t)||x.t<goal.formedTick||x.t>=o.t||
 !int(x.event)||x.event===0||!time(x.at)||x.at>=o.at||!validEffect(x.effect)))return no('interruption-or-unverified-result');
 if(attempts.some(x=>good.includes(x.effect)))return no('physical-purpose-achieved');
 if(attempts.length>=R.maxAttempts||new Set(attempts.map(x=>x.motor)).size!==attempts.length)return no('attempt-budget');
 const earlier=physical.filter(x=>same(scope,x)&&time(x.at)&&x.at<o.at&&int(x.event)&&x.event>0&&int(x.sequence)&&str(x.target)&&str(x.cue)&&str(x.motor)&&Number.isFinite(x.paid)&&x.paid>0&&validEffect(x.effect));
 // An actually attempted negative must still be grounded in private memory.
 if(attempts.some(x=>!earlier.some(r=>r.event===x.event&&r.target===x.target&&r.motor===x.motor&&r.effect===x.effect&&r.at===x.at)))return no('attempt-proof-missing');
 const base=menu.choices[0],ownBase=o.baseCue;
 if(str(ownBase)&&earlier.some(r=>r.cue===ownBase&&r.motor===base.action.type&&good.includes(r.effect))&&base.action.targetId!==goal.target)return no('preserve-known-incumbent');
 const seq=1+Math.max(0,...earlier.map(r=>r.sequence)),options=[];
 for(let i=0;i<menu.choices.length;i++){
  const c=menu.choices[i],act=c.action,gap=base.score-c.score;
  if(i===menu.sequence||i===menu.freeHand||act.targetId!==goal.target||!goal.motors.includes(act.type)||gap<0||gap>=R.nearTie||
   attempts.some(x=>x.motor===act.type)||earlier.some(r=>r.target===goal.target&&r.motor===act.type&&r.effect===bad))continue;
  const matching=earlier.filter(r=>r.target!==goal.target&&r.motor===act.type),distinct=rs=>[...new Map(rs.map(r=>[r.target,r])).values()];
  const specific=distinct(matching.filter(r=>r.cue===goal.cue)),other=distinct(matching.filter(r=>r.cue!==goal.cue&&!specific.some(x=>x.target===r.target)));
  const support=specific.length?specific:other;
  if(new Set(support.filter(r=>good.includes(r.effect)).map(r=>r.target)).size<R.minDistinct)continue;
  const q={...scope,target:goal.target,cue:goal.cue,motor:act.type,at:o.at,sequence:seq},p=model.predict(q),h=p?.hierarchical;
  if(!h||h.specificCount!==specific.length||h.otherCount!==other.length||!equal(h.specificEvents,specific.map(r=>r.event))||!equal(h.otherEvents,other.map(r=>r.event))||
   !Array.isArray(h.probabilities)||h.probabilities.length!==3||h.probabilities.some(x=>!Number.isFinite(x)||x<0||x>1)||Math.abs(h.probabilities.reduce((a,b)=>a+b,0)-1)>1e-8)continue;
  const pChange=h.probabilities[0]+h.probabilities[1]; // host-observable physical categories, not nutritional value
  options.push({index:i,choice:structuredClone(c),gap,forecast:structuredClone(h),pChange,support:support.filter(r=>good.includes(r.effect)).map(r=>({target:r.target,event:r.event,at:r.at,effect:r.effect})),query:q});
 }
 if(!options.length)return no('no-supported-near-tie');
 options.sort((a,b)=>b.pChange-a.pChange||a.gap-b.gap||a.index-b.index);
 const top=options[0];if(options.length>1&&Math.abs(top.pChange-options[1].pChange)<1e-12&&top.gap===options[1].gap)return no('ambiguous-equal-inquiry',{options});
 return no(top.index===0?'native-already-supported':'eligible',{...top,base:structuredClone(base),options});
}
