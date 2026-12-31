import {bodyAllows,cue,distance} from './peer-cue.mjs';
import {appraiseBodyPaths,relevantNeeds} from './body-relevance.mjs';
const motor=new Set(['pull','grasp','strike']);
const acquire=new Set(['pull','grasp']);
const disrupt=new Set(['sample','release','catch','pull','grasp','strike']);
const positive=r=>['material-detached','custody-acquired'].includes(r.effect);
const err=reason=>({reason});
const inScope=(x,v,s)=>x.actor===v.actor&&x.epoch===v.epoch&&x.session===s.session&&x.scene===v.scene;
export function bodyOpportunity(entry,scope,memory,own,attempts,acquisitions,kind){
 const {trace:tr,view:v,body,lifecycle,at,t}=entry;
 if(!v||!scope||scope.actor!==v.actor||scope.epoch!==v.epoch||!memory||!Number.isFinite(at)||!Number.isSafeInteger(t)||!bodyAllows(body,lifecycle)||!tr?.choices?.length||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!entry.actualMatch||entry.need!=='understanding')return err('priority-or-scope');
 if(!relevantNeeds(body).length)return err('no-current-need');
 const base=tr.choices[0],a=base.action;
 if(!Number.isFinite(base.score)||!a?.targetId||!(kind==='acquisition'?motor.has(a.type):['inspect_object','strike'].includes(a.type)))return err('not-compatible-incumbent');
 const known=own.filter(r=>inScope(r,v,scope)&&r.at<at);
 const history=attempts.filter(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<t&&d.at<at);
 const query=(sourceTarget,sourceCue,firstMotor)=>memory.expect({...scope,scene:v.scene,sourceTarget,sourceCue,firstMotor,at});
 let target=null,sourceCue=null,acq=null;
 if(kind==='acquisition'){
  const candidates=v.objects.filter(o=>o.id===a.targetId);
  target=candidates[0];sourceCue=cue(target);
  if(candidates.length!==1||target.scene!==v.scene||target.motion!=='still'||!(target.count>0)||!sourceCue||distance(v.position,target.position)>80||v.inventory.includes(target.id))return err('source-not-visible-feasible');
  if(known.some(r=>r.cue===sourceCue&&r.motor===a.type&&positive(r)))return err('preserve-known-success');
  if(history.some(d=>d.action?.targetId===target.id&&motor.has(d.action.type)))return err('already-tried-source');
  if(appraiseBodyPaths(query(target.id,sourceCue,a.type),body).support.length)return err('incumbent-relevant');
 }else if(kind==='continuation'){
  if(!v.inventory.includes(a.targetId))return err('not-held');
  const candidates=acquisitions.filter(r=>inScope(r,v,scope)&&r.outputTarget===a.targetId&&r.completedTick<t&&r.acquiredAt<at).sort((a,b)=>b.acquiredAt-a.acquiredAt);
  acq=candidates[0];
  if(!acq||!acq.sourceCue||!acq.outputCue||!acquire.has(acq.firstMotor))return err('no-certified-acquisition');
  if(history.some(d=>d.t>acq.completedTick&&d.action?.targetId===a.targetId&&disrupt.has(d.action.type)))return err('continuity-interrupted');
  if(known.some(r=>r.cue===acq.outputCue&&r.motor===a.type&&positive(r)))return err('preserve-known-success');
 }else return err('invalid-kind');
 const options=[];
 for(let index=1;index<tr.choices.length;index++){
  const c=tr.choices[index],b=c.action,gap=base.score-c.score;
  if(index===tr.sequence||index===tr.freeHand||b?.targetId!==a.targetId||b.type===a.type||!(gap>0&&gap<1.5))continue;
  if(kind==='acquisition'?!acquire.has(b.type):b.type!=='sample')continue;
  const expectation=kind==='acquisition'?query(target.id,sourceCue,b.type):query(acq.sourceTarget,acq.sourceCue,acq.firstMotor);
  const assessment=appraiseBodyPaths(expectation,body,acq?{outputCue:acq.outputCue,motor:b.type}:null);
  options.push({index,gap,choice:structuredClone(c),assessment});
 }
 const good=options.filter(o=>o.assessment.eligible).sort((a,b)=>a.gap-b.gap||a.index-b.index);
 return good.length?{reason:'eligible',...good[0],...(acq?{acquisition:structuredClone(acq)}:{})}:err(options.length?'no-relevant-conditional-path':'no-near-tie');
}
