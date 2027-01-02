import {createOwnPurposeAccessJudgment} from './own-purpose-access-judgment.mjs';
import {attestGoalAccessTravel} from './native-goal-access-port.mjs';
export function createNativePurposeAccessPort(scope){
 let permit=null;const model=createOwnPurposeAccessJudgment(scope,(_s,e)=>e===permit?e:null);
 return Object.freeze({read:q=>model.read(q),inspect:()=>model.inspect(),close:()=>model.close(),record(g,begin,dispatch,completion,payment){
 const option=g?.query?.options?.[g.selected];if(!option||g.query.purposeAccess!==true)return {reason:'unknown-purpose',authority:false};
 const r=attestGoalAccessTravel(scope,{...g,query:{...g.query,anchor:option.anchor}},begin,dispatch,completion,payment);
 if(!r)return {reason:'unknown-or-unfunded',authority:false};
 permit={...r,option:structuredClone(option)};try{return model.receive(permit)}finally{permit=null;}
 }});
}
