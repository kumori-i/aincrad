// Shared appraisal: learned conditional effects become relevant only in
// relation to current sensed need. It neither decides that food is good nor
// treats an absent observation as a negative reward.
export function relevantNeeds(body){
 if(!body)return [];
 return ['hunger','thirst','energy'].filter(k=>({
  hunger:['peckish','hungry'],thirst:['dry mouth','thirsty'],energy:['waning','low']
 })[k].includes(body[k]));
}
export function appraiseBodyPaths(expectation,body,continuation=null){
 const needs=relevantNeeds(body),paths=expectation?.paths??[];
 const considered=paths.filter(p=>!continuation||
  (p.outputCue===continuation.outputCue&&p.secondMotor===continuation.motor));
 // An observed harm bars optional promotion; missing evidence never does.
 const adverse=considered.some(p=>Object.values(p.effects??{}).some(e=>
  e.reason==='observed-adverse'||(e.harms?.length??0)>0));
 const support=considered.flatMap(p=>needs.filter(n=>p.effects?.[n]?.reason==='conditional-relief'&&
  new Set(p.effects[n].supports?.map(r=>r.sourceTarget)).size>=2)
  .map(need=>({need,outputCue:p.outputCue,secondMotor:p.secondMotor,
    supports:structuredClone(p.effects[need].supports)})));
 return {needs,adverse,support,eligible:!adverse&&support.length>0};
}
