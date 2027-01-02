// Reuse existing inherited own-evidence expert appraisal. The candidate
// representations are supplied, but their reliability is learned from
// this individual's causally authenticated physical outcomes.
import {createOwnCategoricalExpertJudgment} from './own-categorical-expert-judgment.mjs';
export const MOTOR_EXPERT_NAMES=Object.freeze(['percept','strict','regional','motor']);
function rated(v){
 if(!v||v.events<4||v.targets<2||!v.n)return null;
 const f=v.success/v.n;return f>=.8?'reached':f<=.2+1e-9?'blocked':null;
}
const direct=v=>v&&Number.isFinite(v.estimate)?v.estimate>=.5?'reached':'blocked':null;
export function motorForecasts(strict,regional){return [
 {name:'percept',label:rated(strict?.percept)},
 {name:'strict',label:direct(strict)},
 {name:'regional',label:direct(regional)},
 {name:'motor',label:rated(strict?.motor)}];}
export function createMotorExpert(scope,attest){
 const model=createOwnCategoricalExpertJudgment(scope,MOTOR_EXPERT_NAMES,attest);
 return Object.freeze({observe:r=>model.receive(r),read:(t,forecasts)=>{
 const selection=model.choose({...scope,t,authority:false});const selected=selection.selected?forecasts.find(f=>f.name===selection.selected):null;
 return {...selection,label:selected?.label??null,forecasts};},inspect:()=>model.inspect(),close:()=>model.close()});
}
