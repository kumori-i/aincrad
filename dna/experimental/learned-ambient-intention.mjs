// Innate regulation concerns the agent's own sensed thermal discomfort;
// the learned mapping from an observed feature to ambient effect is private
// experience. No source type, roof/temperature map, or authored task reward.
const axes=['warmth','wind','precipitation'];
const thermalMode=b=>['shivering','dangerously cold'].includes(b?.thermal)?'cold':['overheated','dangerously hot'].includes(b?.thermal)?'hot':null;
const point=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const appearance=o=>o?.appearance&&['shape','texture','color'].every(k=>typeof o.appearance[k]==='string')?[o.appearance.shape,o.appearance.texture,o.appearance.color]:null;
const no=reason=>({reason,authority:false});
export function ambientCareEligible(b,lifecycle){
 return lifecycle==='AWAKE'&&thermalMode(b)!==null&&b.thirst==='quenched'&&['content','peckish','hungry'].includes(b.hunger)&&['steady','waning','low'].includes(b.energy)&&
 !['winded','exhausted'].includes(b.stamina)&&!['weary','exhausted'].includes(b.fatigue)&&!['sleepy','struggling to stay awake','groggy'].includes(b.sleepiness)&&b.sleep==='awake'&&['none','aching'].includes(b.pain)&&!['unconscious','recovering'].includes(b.overall);
}
export function learnedAmbientApproach(frame,recall,{reach=40,vision=400}={}){
 if(!frame||!ambientCareEligible(frame.body,frame.lifecycle)||!point(frame.position)||!Number.isFinite(frame.at)||!Array.isArray(frame.cues)||typeof recall!=='function'||!Number.isFinite(reach)||reach<=0||!Number.isFinite(vision)||vision<=reach)return no('body-or-scope');
 const mode=thermalMode(frame.body),a=frame.ambient;
 if(!a||typeof a.weather!=='string'||typeof a.timeOfDay!=='string'||!axes.every(k=>typeof a[k]==='string'))return no('no-own-sensation');
 const desired=mode==='cold'?['comfortable','warm']:['comfortable','cool'];
 const inappropriate=mode==='cold'?['cold','cool']:['warm','hot'];
 if(!inappropriate.includes(a.warmth))return no('current-ambient-not-adverse');
 const options=[];
 for(const c of frame.cues){
  const ap=appearance(c);if(c.motion!=='still'||!point(c.position)||!ap||typeof c.id!=='string'||distance(c.position,frame.position)<=reach||distance(c.position,frame.position)>vision)continue;
  const q={actor:frame.actor,session:frame.session,epoch:frame.epoch,scene:frame.scene,at:frame.at,appearance:ap,context:[a.weather,a.timeOfDay],ambient:axes.map(k=>a[k])};
  const p=recall(q);
  if(!p||p.authority!==false||!Number.isSafeInteger(p.support)||p.support<1||!Array.isArray(p.expected)||p.expected.length!==3||p.expected.some(x=>typeof x!=='string')||!desired.includes(p.expected[0]))continue;
  options.push({cue:{id:c.id,position:c.position,appearance:ap},query:q,expectation:p,distance:distance(c.position,frame.position)});
 }
 options.sort((a,b)=>b.expectation.support-a.expectation.support||a.distance-b.distance||a.cue.id.localeCompare(b.cue.id));
 return options.length?{reason:'eligible',authority:false,kind:'approach',mode,...options[0]}:no('no-prior-useful-visible-cue');
}
// The stay trial is a limited first-hand test, then continuation is supported
// only by a prior own paid stationary trial with measured easing of strain.
export function learnedAmbientStay(frame,goal,{maxWaits=6,reach=40}={}){
 if(!frame||!ambientCareEligible(frame.body,frame.lifecycle)||!goal||!goal.arrived||thermalMode(frame.body)!==goal.mode||!point(frame.position)||!Number.isFinite(frame.at)||!Number.isFinite(goal.arrivedAt)||!Number.isSafeInteger(goal.waits)||goal.waits<0||goal.waits>=maxWaits||frame.at<goal.arrivedAt||
    !Number.isFinite(frame.strain)||frame.strain<0)return no('body-or-goal');
 if(!frame.cues?.some(c=>c.id===goal.cue.id&&c.motion==='still'&&point(c.position)&&distance(c.position,frame.position)<=reach&&JSON.stringify(appearance(c))===JSON.stringify(goal.cue.appearance)))return no('feature-not-currently-local');
 if(!Array.isArray(goal.expectation?.expected)||goal.expectation.expected.length!==3||!frame.ambient||!goal.expectation.expected.every((x,i)=>frame.ambient[axes[i]]===x))return no('predicted-ambient-not-experienced');
 if(goal.waits>0&&(!goal.lastPaidWait||!['endedAt','startingStrain','endingStrain'].every(k=>Number.isFinite(goal.lastPaidWait[k]))||goal.lastPaidWait.endingStrain>=goal.lastPaidWait.startingStrain||goal.lastPaidWait.endedAt>=frame.at))return no('no-own-paid-easing');
 return {reason:'eligible',authority:false,kind:'stay',mode:goal.mode,cue:goal.cue,expectation:goal.expectation,waits:goal.waits,strain:frame.strain};
}
