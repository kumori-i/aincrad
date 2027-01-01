import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {EXPERIENCE_RULES} from '../index.mjs';
import {DEPENDENCY_RULES,PREDICTION_RULES,GENERAL_SPECIFIC_RULES,FEATURE_RULES,SELECTIVE_FEATURE_RULES,BODY_CHAIN_RULES,AMBIENT_CHANGE_RULES,DIRECTED_PREFIX_RULES,OBSERVED_MOTOR_RULES,TENTATIVE_TRANSFER_RULES,INTERRUPTED_LINEAGE_RULES,PENDING_BODY_RULES,COMPOSITION_RULES,OWN_BODY_FORECAST_RULES,BODY_SURPRISE_RULES,LOOSE_PROCEDURE_RULES,READINESS_RULES,STATE_TRANSITION_RULES,STATE_PREREQUISITE_RULES,OUTPUT_CONTINUITY_RULES,LEARNED_OUTPUT_GOAL_RULES,OWN_POSE_CONTRAST_RULES,PREPARED_INQUIRY_RULES,VISIBLE_NO_CHANGE_RULES,BODY_CHAIN_ARCHIVE_RULES,CUSTODY_MOTOR_BINDING_RULES,OBSERVED_SAMPLE_INQUIRY_RULES,VISIBLE_LOCATION_RULES,SPATIAL_NOVELTY_RULES,PEER_LOCATION_VISIT_RULES} from '../experimental.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const g=read('genome.json'),p=read('package.json'),caps=read('capabilities.json');
assert.equal(g.schema,1);assert.equal(g.genomeVersion,p.version);assert.equal(g.genomeVersion,caps.dnaVersion);
assert.equal(g.assembly,'descriptive-research-manifest');
assert.deepEqual(g.initialIndividualState,{experiencedOutcomes:'empty',learnedDependencies:'empty',contextNoveltyLedger:'empty',acquiredKnowledge:'empty',sharedAcquiredMemory:false,pretrainedWeights:false});
const paths=p=>typeof p==='string'&&!p.includes('..')&&existsSync(new URL('../../'+p,import.meta.url));
const capIds=new Set(caps.capabilities.map(c=>c.id)),ports=new Set(g.ports.map(p=>p.id)),modules=new Set();
assert.equal(ports.size,g.ports.length);
for(const m of g.modules){
 assert(!modules.has(m.id));modules.add(m.id);assert(m.requires.every(p=>ports.has(p)));assert(m.capabilities.every(x=>capIds.has(x)));
 assert(m.implementation.every(paths));
 assert(['stable-research','experimental-opt-in','native-host','research-only','planned'].includes(m.status));
 if(m.status==='planned')assert.equal(m.implementation.length,0);
 else assert(m.implementation.length);
 if(m.entry){assert(paths(m.entry));const e=await import(new URL('../../'+m.entry,import.meta.url));assert.equal(typeof e[m.factory],'function');}
}
const byId=id=>g.modules.find(m=>m.id===id);
assert.deepEqual(byId('firsthand-experience').parameters,EXPERIENCE_RULES);
assert.deepEqual(byId('dependency-memory').parameters,DEPENDENCY_RULES);
assert.deepEqual(byId('outcome-prediction').parameters,PREDICTION_RULES);
assert.deepEqual(byId('general-specific-prediction').parameters,GENERAL_SPECIFIC_RULES);
assert.deepEqual(byId('feature-prediction').parameters,FEATURE_RULES);
assert.deepEqual(byId('selective-feature-relevance').parameters,SELECTIVE_FEATURE_RULES);
assert.deepEqual(byId('body-effect-chain').parameters,BODY_CHAIN_RULES);
assert.deepEqual(byId('ambient-observation-memory').parameters,AMBIENT_CHANGE_RULES);
assert.deepEqual(byId('directed-visual-prefix').parameters,DIRECTED_PREFIX_RULES);
assert.deepEqual(byId('observed-motor-source-memory').parameters,OBSERVED_MOTOR_RULES);
assert.deepEqual(byId('tentative-own-procedure-transfer').parameters,TENTATIVE_TRANSFER_RULES);
assert.deepEqual(byId('interrupted-material-lineage').parameters,INTERRUPTED_LINEAGE_RULES);
assert.deepEqual(byId('pending-body-episode').parameters,PENDING_BODY_RULES);
assert.deepEqual(byId('material-composition').parameters,COMPOSITION_RULES);
assert.deepEqual(byId('own-body-forecast').parameters,OWN_BODY_FORECAST_RULES);
assert.deepEqual(byId('own-body-surprise').parameters,BODY_SURPRISE_RULES);
assert.deepEqual(byId('own-loose-procedure').parameters,LOOSE_PROCEDURE_RULES);
assert.deepEqual(byId('own-readiness').parameters,READINESS_RULES);
assert.deepEqual(byId('own-state-transition').parameters,STATE_TRANSITION_RULES);
assert.deepEqual(byId('compose-prerequisite').parameters,STATE_PREREQUISITE_RULES);
assert.deepEqual(byId('own-output-continuity').parameters,OUTPUT_CONTINUITY_RULES);
assert.deepEqual(byId('learned-output-goal').parameters,LEARNED_OUTPUT_GOAL_RULES);
assert.deepEqual(byId('own-pose-contrast').parameters,OWN_POSE_CONTRAST_RULES);
assert.deepEqual(byId('prepared-inquiry-goal').parameters,PREPARED_INQUIRY_RULES);
assert.deepEqual(byId('peer-visible-no-change-memory').parameters,VISIBLE_NO_CHANGE_RULES);
assert.deepEqual(byId('consolidating-own-body-associations').parameters,BODY_CHAIN_ARCHIVE_RULES);
assert.deepEqual(byId('tentative-custody-motor-binding').parameters,CUSTODY_MOTOR_BINDING_RULES);
assert.deepEqual(byId('observed-sample-inquiry').parameters,OBSERVED_SAMPLE_INQUIRY_RULES);
assert.deepEqual(byId('visible-location-familiarity').parameters,VISIBLE_LOCATION_RULES);
assert.deepEqual(byId('spatial-novelty-arbitration').parameters,SPATIAL_NOVELTY_RULES);
assert.deepEqual(byId('peer-visible-location-visit').parameters,PEER_LOCATION_VISIT_RULES);
// Native research source has host-relative imports; keep exact configured values
// checked against its immutable source without executing the native lab.
const reg=readFileSync(new URL('../../docs/research/bottom-up-2026-12-30-native-regulation/decision-regulation.mjs',import.meta.url),'utf8');
const r=reg.match(/RULES=Object\.freeze\(\{([^}]+)\}\)/);assert(r);
const parsed=Object.fromEntries(r[1].split(',').map(k=>{const [key,v]=k.split(':');return [key,Number(v)];}));
assert.deepEqual(byId('persistence-regulation').parameters,parsed);
console.log(g.modules.length+' genome modules and '+g.ports.length+' ports validated');
