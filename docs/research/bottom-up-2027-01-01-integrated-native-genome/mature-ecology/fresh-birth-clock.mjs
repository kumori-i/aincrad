// Research harness only: enter an already-aged world with a blank
// individual while preserving every relative timer and body stock.
import {createNpc} from './source/src/npc-state.js';
export const BIRTH_CLOCK_FIELDS=Object.freeze([
 ['elapsed'],['lifecycleAt'],['nextDecisionAt'],['bodyFeedback','since'],['modelBudget','since'],
 ['cognition','bornAt'],['cognition','lastUpdateAt'],['cognition','lastKnowledgeAt'],['cognition','lastPlanAt'],['cognition','lastNoteAt'],['cognition','shelterState','departureUntil'],
 ['discovery','lastAttemptAt'],['discovery','lastDialogueAt'],['discovery','search','startedAt'],
 ['presentation','rescueUntil'],['presentation','drinkUntil'],['presentation','eatUntil']
].map(Object.freeze));
function shift(obj,offset){for(const path of BIRTH_CLOCK_FIELDS){const target=path.slice(0,-1).reduce((x,k)=>x[k],obj),last=path.at(-1);if(!Number.isFinite(target[last]))throw new Error('changed fresh clock field');target[last]+=offset;}return obj;}
export function freshActorAtWorldTime({id,seed,position,at}){
 if(!['aster','mira'].includes(id)||!Number.isSafeInteger(seed)||!Number.isFinite(at)||at<0||!Number.isFinite(position?.x)||!Number.isFinite(position?.y))throw new TypeError('invalid fresh birth');
 const npc=createNpc({id,mode:'discovery',seed});npc.position={...position};
 // physiology.clockHours, awakeHours and all stocks are unchanged:
 // the world existed before this body, not before its own experience.
 return shift(npc,at);
}
export function normalizeBirthTimes(npc,at){return shift(structuredClone(npc),-at);}
