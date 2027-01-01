import {classifyTypedOutcome} from './typed-outcome.mjs';
import {bodyAllows,cue,distance} from './peer-cue.mjs';
import {relevantNeeds} from './body-relevance.mjs';
import {composeMaterialHypothesis} from './composition.mjs';
const same=(q,r)=>['actor','session','epoch','scene'].every(k=>q[k]===r[k]);
const acqMotors=['pull','grasp'],motors=['inspect_object','strike','pull','grasp'],disrupt=['sample','release','catch','pull','grasp','strike'],positive=r=>r.held&&['material-detached','custody-acquired'].includes(r.effect);
export function projectPhysical(c){
 const x=classifyTypedOutcome(c.actorId,c);if(!x.ok||!motors.includes(x.request.type))return null;
 const out=x.effect==='material-detached'?x.evidence.successor:x.effect==='custody-acquired'?x.evidence.sourceAfter:null,held=!!out&&c.end.inventory.includes(out.id);
 return {actor:c.actorId,session:c.completion.token.session,epoch:c.completion.token.epoch,scene:c.start.scene,t:c.t,endTick:c.endTick,startedAt:x.clock.startedAt,at:x.clock.endedAt,event:x.eventId,target:x.request.targetId,cue:cue(x.evidence.sourceBefore),motor:x.request.type,effect:x.effect,outputTarget:out?.id??null,outputCue:cue(out),held};
}
export function compositionOpportunity(m,scope,physical,body,decisions){
 const v=m.view,tr=m.trace,base=tr?.choices?.[0],act=base?.action,no=()=>[];
 if(!scope||scope.actor!==v?.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||!m.actualMatch||m.need!=='understanding'||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!bodyAllows(m.body,m.lifecycle)||!relevantNeeds(m.body).length||!motors.includes(act?.type))return no();
 const q={actor:v.actor,session:scope.session,epoch:v.epoch,scene:v.scene,at:m.at,needs:relevantNeeds(m.body)};
 const own=physical.filter(p=>same(q,p)&&p.at<m.at).slice(-64),obj=v.objects.filter(o=>o.id===act.targetId),o=obj[0];
 if(obj.length!==1||o.scene!==v.scene||!cue(o))return no();
 const earlier=decisions.filter(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<m.t);
 if(own.some(p=>p.cue===cue(o)&&p.motor===act.type&&positive(p)))return no();
 const held=v.inventory.includes(o.id);
 if(!held&&(o.motion!=='still'||!(o.count>0)||distance(o.position,v.position)>80))return no();
 let acq=null;
 if(held){
  if(!['inspect_object','strike'].includes(act.type))return no();
  acq=own.filter(p=>positive(p)&&p.outputTarget===o.id&&p.outputCue===cue(o)&&acqMotors.includes(p.motor)).at(-1);
  if(!acq||earlier.some(d=>d.t>acq.endTick&&d.action.targetId===o.id&&disrupt.includes(d.action.type)))return no();
 }
 const gates=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score,a=c.action;
  if(i===tr.sequence||i===tr.freeHand||a.targetId!==o.id||a.type===act.type||!(gap>0&&gap<1.5)||!(held?a.type==='sample':acqMotors.includes(a.type)))continue;
  if(!held&&earlier.some(d=>d.action.targetId===o.id&&d.action.type===a.type))continue;
  const query={...q,sourceTarget:held?acq.target:o.id,sourceCue:held?acq.cue:cue(o),firstMotor:held?acq.motor:a.type,secondMotor:'sample',...(held?{heldTarget:o.id,outputCue:cue(o),acquisitionEvent:acq.event}:{})};
  const hyp=composeMaterialHypothesis(physical,body,query);
  if(hyp.reason!=='composed-material-hypothesis')continue;
  gates.push({t:m.t,at:m.at,actor:v.actor,mode:held?'held-continuation':'acquisition',target:o.id,index:i,gap,base:base.action,choice:a,query,hypothesis:hyp});
 }
 return gates;
}
