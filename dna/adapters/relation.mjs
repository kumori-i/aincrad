import {attestedRelation,pairContext} from './relation-evidence.mjs';
import {createExperienceLearner} from '../experience-learner.mjs';
// Stationary-body geometry is one host adapter, not a universal sensory model.
export const relationAdapter=Object.freeze({attest:attestedRelation,contextFor:(views,id)=>pairContext(views,id)?.key??null});
export function createRelationLearner(actor){return createExperienceLearner(actor,relationAdapter);}
