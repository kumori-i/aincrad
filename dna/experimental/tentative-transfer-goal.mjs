// A tentative procedure association can outlive its first successful
// prerequisite. Unlike a task policy, the inherited mechanism knows
// neither the names of actions nor the meaning of an effect. The host
// attests paid physical prerequisites and current sensed output custody;
// the individual supplies independently learned bodily consequences.
import {tentativeBodyTransfer} from './tentative-body-transfer.mjs';
export const TENTATIVE_TRANSFER_GOAL_RULES=Object.freeze({maxSeconds:60,minDistinctIngestions:2});
const keys=['actor','session','epoch','scene'],same=(s,x)=>s&&x&&keys.every(k=>s[k]===x[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,time=x=>Number.isFinite(x)&&x>=0,int=x=>Number.isSafeInteger(x)&&x>=0;
const valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&int(s.epoch);
const unique=x=>Array.isArray(x)&&new Set(x).size===x.length&&x.every(str);
const no=reason=>({reason,support:[],authority:false});
export function formTentativeTransferGoal(scope,proposal,receipt,records){
 if(!valid(scope)||!same(scope,proposal)||!same(scope,receipt)||!Array.isArray(records)||receipt.verified!==true||
  !int(proposal.tick)||!int(receipt.endTick)||!(proposal.tick<receipt.endTick)||!time(proposal.at)||!time(receipt.startedAt)||!time(receipt.at)||proposal.at!==receipt.startedAt||!(proposal.at<receipt.at)||
  !Number.isFinite(receipt.paid)||receipt.paid<=0||receipt.paid>receipt.at-receipt.startedAt+1e-8||!int(receipt.event)||receipt.event===0||
  !str(proposal.source)||!str(proposal.sourceCue)||!str(proposal.firstMotor)||!str(proposal.secondMotor)||!unique(proposal.needs)||!proposal.needs.length||
  receipt.source!==proposal.source||receipt.sourceCue!==proposal.sourceCue||receipt.motor!==proposal.firstMotor||!str(receipt.output)||!str(receipt.outputCue)||receipt.outputHeld!==true)return null;
 const q={...scope,at:proposal.at,sourceTarget:proposal.source,sourceCue:proposal.sourceCue,secondMotor:proposal.secondMotor,needs:proposal.needs,acquireMotors:[proposal.firstMotor]},z=tentativeBodyTransfer(records,q);
 const support=z.evidence.filter(r=>r.outputCue===receipt.outputCue&&r.effect==='sustained'&&r.pain==='none'&&int(r.recognitionEvent)&&r.recognitionEvent>0);
 if(!z.supportedMotors.includes(proposal.firstMotor)||new Set(support.map(r=>r.ingestionId)).size<TENTATIVE_TRANSFER_GOAL_RULES.minDistinctIngestions)return null;
 return {...scope,source:proposal.source,sourceCue:proposal.sourceCue,output:receipt.output,outputCue:receipt.outputCue,firstMotor:proposal.firstMotor,secondMotor:proposal.secondMotor,formedAt:receipt.at,formedTick:receipt.endTick,event:receipt.event,queryAt:proposal.at,needs:[...proposal.needs],support:structuredClone(support),uncertain:true,authority:false};
}
export function queryTentativeTransferGoal(scope,goal,observation,records,attempts){
 if(!valid(scope)||!same(scope,goal)||!same(scope,observation)||goal.uncertain!==true||goal.authority!==false||!time(goal.formedAt)||!int(goal.formedTick)||!time(observation.at)||!int(observation.tick)||!(observation.at>goal.formedAt&&observation.at-goal.formedAt<=TENTATIVE_TRANSFER_GOAL_RULES.maxSeconds&&observation.tick>goal.formedTick)||!Array.isArray(records)||!Array.isArray(attempts)||!Array.isArray(goal.support))return no('scope-or-expired');
 if(observation.output!==goal.output||observation.outputCue!==goal.outputCue||observation.outputHeld!==true||observation.protected!==false||!unique(observation.needs)||!unique(goal.needs))return no('purpose-or-state-changed');
 if(attempts.some(x=>x.actor===scope.actor&&x.epoch===scope.epoch&&x.t>goal.formedTick&&x.t<observation.tick&&x.action?.targetId===goal.output))return no('intervening-own-target-action');
 const needs=observation.needs.filter(n=>goal.needs.includes(n));if(!needs.length)return no('no-current-relevant-need');
 const q={...scope,at:observation.at,sourceTarget:goal.source,sourceCue:goal.sourceCue,secondMotor:goal.secondMotor,needs,acquireMotors:[goal.firstMotor]},z=tentativeBodyTransfer(records,q);
 if(!z.supportedMotors.includes(goal.firstMotor))return no('private-evidence-revised');
 const support=z.evidence.filter(r=>r.outputCue===goal.outputCue&&r.effect==='sustained'&&r.pain==='none'&&goal.support.some(p=>p.ingestionId===r.ingestionId&&p.recognitionEvent===r.recognitionEvent&&p.sourceTarget===r.sourceTarget&&p.recognizedAt===r.recognizedAt));
 if(new Set(support.map(r=>r.ingestionId)).size<TENTATIVE_TRANSFER_GOAL_RULES.minDistinctIngestions)return no('private-evidence-revised');
 return {reason:'tentative-continuation-supported',motor:goal.secondMotor,target:goal.output,needs,support:structuredClone(support),uncertain:true,authority:false};
}
