// Explicitly opted-in research extensions. Not used by the stable learning
// entry point or the native game. The ledger requires a trusted host adapter.
export {createContextNovelty} from './adapters/context-novelty.mjs';
export {selectiveScores,discountForVerb} from './experimental/selective-curiosity.mjs';
export {createDependencyLearner,DEPENDENCY_RULES} from './experimental/dependency-learner.mjs';
export {relationalDependencyAdapter,createRelationalDependencyLearner} from './adapters/relational-dependency.mjs';
export {continuationGate} from './experimental/continuation-gate.mjs';

export {createOutcomePredictor,PREDICTION_RULES} from './experimental/outcome-predictor.mjs';

export {createGeneralSpecificPredictor,GENERAL_SPECIFIC_RULES} from './experimental/general-specific.mjs';

export {createFeaturePredictor,FEATURE_RULES} from "./experimental/feature-predictor.mjs";

export {createSelectiveFeaturePredictor,SELECTIVE_FEATURE_RULES} from "./experimental/selective-feature.mjs";

export {createBodyChainMemory,BODY_CHAIN_RULES} from "./experimental/body-chain-memory.mjs";

export {appraiseBodyPaths,relevantNeeds} from './experimental/body-relevance.mjs';

export {expectedPredictiveChange,LEARNING_PROGRESS_RULES} from './experimental/predictive-change.mjs';

export {arbitrateGenome} from './experimental/unified-arbitration.mjs';

export {createDevelopmentalGenome} from './experimental/developmental-genome.mjs';

export {createAgencyDisplacement,DISPLACEMENT_RULES} from './experimental/agency-displacement.mjs';

export {createFunctionalAppraisal,APPRAISAL_RULES} from './experimental/functional-appraisal.mjs';

export {projectAppraisalPose,poseDelta,EXPRESSION_RULES} from './experimental/expression-pose.mjs';
export {createExpressionAssociation} from './experimental/expression-association.mjs';

export {calibrateOwnMotion} from "./experimental/own-motion-calibration.mjs";

export {createExpressionTemporal,TEMPORAL_RULES} from "./experimental/expression-temporal.mjs";

export {createAvailabilityMemory,ACCESS_MEMORY_RULES} from "./experimental/availability-memory.mjs";

export {radialVector,radiusAt,radialSegments,createRadialMemory} from "./experimental/radial-memory.mjs";
export {prefixWindows,createPrefixMemory} from "./experimental/prefix-memory.mjs";

export {createConsolidatingPredictor,CONSOLIDATION_RULES} from "./experimental/consolidating-predictor.mjs";

export {anticipatePeerEffect} from "./experimental/peer-anticipation.mjs";
export {createDelayedSocialMemory,DELAYED_SOCIAL_RULES} from "./experimental/delayed-social-memory.mjs";

export {createModularDevelopmentalGenome} from "./experimental/modular-developmental-genome.mjs";

export {createContextAppraisal,CONTEXT_APPRAISAL_RULES} from "./experimental/context-appraisal.mjs";

export {createLifetimeHistory,LIFETIME_HISTORY_RULES} from "./experimental/lifetime-history.mjs";

export {createAdmissionMemory,ADMISSION_RULES} from "./experimental/admission-memory.mjs";

export {attestReachEnvelope} from "./experimental/reach-envelope.mjs";

export {createAdaptiveCadence,CADENCE_RULES} from "./experimental/adaptive-cadence.mjs";

export {createAmbientChangeMemory,AMBIENT_CHANGE_RULES} from './experimental/ambient-change-memory.mjs';

export {directedPrefixWindows,DIRECTED_PREFIX_RULES} from './experimental/directed-prefix.mjs';

export {createObservedMotorSourceMemory,OBSERVED_MOTOR_RULES} from './experimental/observed-motor-source-memory.mjs';

export {tentativeBodyTransfer,TENTATIVE_TRANSFER_RULES} from './experimental/tentative-body-transfer.mjs';

export {createInterruptedLineageMemory,INTERRUPTED_LINEAGE_RULES} from './experimental/interrupted-lineage-memory.mjs';

export {createPendingBodyEpisodeMemory,PENDING_BODY_RULES} from './experimental/pending-body-episode.mjs';

export {composeMaterialHypothesis,COMPOSITION_RULES} from './experimental/material-composition.mjs';

export {createOwnBodyForecast,OWN_BODY_FORECAST_RULES} from './experimental/own-body-forecast.mjs';

export {createOwnBodySurprise,BODY_SURPRISE_RULES} from './experimental/own-body-surprise.mjs';

export {createOwnLooseProcedureMemory,LOOSE_PROCEDURE_RULES} from './experimental/own-loose-procedure.mjs';

export {createOwnReadinessMemory,READINESS_RULES} from './experimental/own-readiness.mjs';
export {createOwnStateTransitionMemory,STATE_TRANSITION_RULES} from './experimental/own-state-transition.mjs';
export {composeStatePrerequisites,STATE_PREREQUISITE_RULES} from './experimental/compose-prerequisite.mjs';

export {createOwnOutputContinuity,OUTPUT_CONTINUITY_RULES} from './experimental/own-output-continuity.mjs';
export {deriveOwnOutputRelevance} from './experimental/derive-output-relevance.mjs';
export {formLearnedOutputGoal,queryLearnedOutputGoal,LEARNED_OUTPUT_GOAL_RULES} from './experimental/learned-output-goal.mjs';

export {createOwnPoseContrast,OWN_POSE_CONTRAST_RULES} from './experimental/own-pose-contrast.mjs';

export {formPreparedInquiryGoal,queryPreparedInquiryGoal,PREPARED_INQUIRY_RULES} from './experimental/prepared-inquiry-goal.mjs';

export {recognizeVisibleNoChange,VISIBLE_NO_CHANGE_RULES} from './experimental/peer-visible-no-change.mjs';
export {createNativePeerNoChangePort as createPeerVisibleNoChangeMemory} from './experimental/native-peer-no-change-port.mjs';

export {createConsolidatingBodyChain,BODY_CHAIN_ARCHIVE_RULES} from './experimental/consolidating-body-chain.mjs';

export {createOwnLocalTransition} from './experimental/own-local-transition.mjs';

export {ambientCareEligible,learnedAmbientApproach,learnedAmbientStay} from './experimental/learned-ambient-intention.mjs';

export {createOwnAmbientEffectMemory,AMBIENT_EFFECT_RULES} from './experimental/own-ambient-effect.mjs';
export {assessOwnAmbientPersistence,AMBIENT_PERSISTENCE_RULES} from './experimental/own-ambient-persistence.mjs';

export {bindVisibleCustodyMotor,bindVisibleCustodyMotorWithResolvedIdentity,createTentativeCustodyMotorMemory,CUSTODY_MOTOR_BINDING_RULES} from './experimental/bind-visible-custody-motor.mjs';

export {observedSampleInquiry,OBSERVED_SAMPLE_INQUIRY_RULES} from './experimental/observed-sample-inquiry.mjs';

export {createVisibleLocationFamiliarity,VISIBLE_LOCATION_RULES} from './experimental/visible-location-familiarity.mjs';

export {assessSpatialNovelty,SPATIAL_NOVELTY_RULES} from './experimental/spatial-novelty-arbitration.mjs';

export {createPeerVisibleLocationVisit,PEER_LOCATION_VISIT_RULES} from './experimental/peer-visible-location-visit.mjs';

export {createOwnLocationInquiryHistory,LOCATION_INQUIRY_RULES} from './experimental/own-location-inquiry-history.mjs';

export {createOwnAmbientAxisTransfer,AMBIENT_AXIS_TRANSFER_RULES} from './experimental/own-ambient-axis-transfer.mjs';

export {compareOwnEvidence,OWN_EVIDENCE_DOMINANCE_RULES} from './experimental/own-evidence-dominance.mjs';

export {createOwnPlannedApproachMemory,PLANNED_APPROACH_RULES} from './experimental/own-planned-approach-memory.mjs';

export {createOwnObservedWindowPredictor,OBSERVED_WINDOW_RULES} from './experimental/own-observed-window-predictor.mjs';
export {createOwnVisibilityContinuityMemory,VISIBILITY_CONTINUITY_RULES} from './experimental/own-visibility-continuity-memory.mjs';
export {createOwnInterventionInformationMemory,INTERVENTION_INFORMATION_RULES} from './experimental/own-intervention-information.mjs';
export {createScenePortRegistryFactory,SCENE_PORT_REGISTRY_RULES} from './experimental/scene-port-registry.mjs';
export {createOwnPlaceSensoryRecurrence,PLACE_SENSORY_RECURRENCE_RULES} from './experimental/own-place-sensory-recurrence.mjs';
export {createOwnSensoryExpertJudgment,SENSORY_EXPERT_RULES} from './experimental/own-sensory-expert-judgment.mjs';

export {formTentativeTransferGoal,queryTentativeTransferGoal,TENTATIVE_TRANSFER_GOAL_RULES} from './experimental/tentative-transfer-goal.mjs';

export {createPrivateHeldGestureMemory,HELD_GESTURE_MEMORY_RULES} from './experimental/private-held-gesture-memory.mjs';

export {createOwnCategoricalExpertJudgment,CATEGORICAL_EXPERT_RULES} from './experimental/own-categorical-expert-judgment.mjs';

export {createGoalAccessMemory,GOAL_ACCESS_RULES} from './experimental/own-goal-access-memory.mjs';
export {createOwnMotorFeasibility,MOTOR_FEASIBILITY_RULES} from './experimental/own-motor-feasibility.mjs';
export {sharedPrerequisiteInquiry,SHARED_PREREQUISITE_RULES} from './experimental/shared-prerequisite-inquiry.mjs';
export {createOwnPaidEffortYield,EFFORT_YIELD_RULES} from './experimental/own-paid-effort-yield.mjs';
export {createOwnSensoryArrivalExpectation,SENSORY_ARRIVAL_RULES} from './experimental/own-sensory-arrival-expectation.mjs';
export {observedPlanExpectation,OBSERVED_PLAN_RULES} from './experimental/observed-plan-expectation.mjs';
export {conditionalGoalContinuation} from './experimental/conditional-goal-continuation.mjs';
export {createPhysicalDiscrepancyRegulation,PHYSICAL_DISCREPANCY_RULES} from './experimental/physical-discrepancy-regulation.mjs';

export {createPrivateCostCalibration,CALIBRATION_RULES} from './experimental/private-cost-calibration.mjs';

export {arbitrateObservedPlans,OBSERVED_PLAN_ARBITRATION_RULES} from './experimental/observed-plan-arbitration.mjs';

export {createPrivatePlanFeasibility,PLAN_FEASIBILITY_RULES} from './experimental/private-plan-feasibility.mjs';

export {createPrivateSourceOutputMemory,SOURCE_OUTPUT_RULES} from './experimental/private-source-output-memory.mjs';
export {createPrivateObservedSequenceMemory,OBSERVED_SEQUENCE_RULES} from './experimental/private-observed-sequence-memory.mjs';
export {observedPredecessorAssociation} from './experimental/observed-predecessor-association.mjs';

export {sourceDetailInquiry,SOURCE_DETAIL_INQUIRY_RULES} from './experimental/source-detail-inquiry.mjs';

export {createPrivateObservedSourceOutput,OBSERVED_SOURCE_OUTPUT_RULES} from './experimental/private-observed-source-output.mjs';
export {createPrivateEpistemicRegulation,EPISTEMIC_RULES} from './experimental/private-epistemic-regulation.mjs';

export {observedOutputInquiry,OBSERVED_OUTPUT_INQUIRY_RULES} from './experimental/observed-output-inquiry.mjs';
export {createPrivateOperationCost,OPERATION_COST_RULES} from './experimental/private-operation-cost.mjs';
export {costAwareSourceInquiry} from './experimental/cost-aware-source-inquiry.mjs';
export {createPrivateOutputStateMemory,OUTPUT_STATE_RULES} from './experimental/private-output-state-memory.mjs';
export {conditionalPossessionPlans,proposeConditionalPossessionGoal,POSSESSION_PLAN_RULES} from './experimental/conditional-possession-plans.mjs';
export {createPrivatePossessionIntent,POSSESSION_INTENT_RULES} from './experimental/private-possession-intent.mjs';
export {observedNovelOutputInquiry,OBSERVED_NOVEL_OUTPUT_RULES} from './experimental/observed-novel-output-inquiry.mjs';
export {ownHeldPurposeRelief,HELD_PURPOSE_RULES} from './experimental/own-held-purpose-relief.mjs';
export {createOwnResourceAvailability,RESOURCE_AVAILABILITY_RULES} from './experimental/own-resource-availability.mjs';
export {createPrivatePeerResourceJudgment,PEER_RESOURCE_JUDGMENT_RULES} from './experimental/private-peer-resource-judgment.mjs';
export {forecastOwnResourceFromPrivatePrefix} from './experimental/private-peer-resource-judgment.mjs';
export {selectOwnResourceExpert,RESOURCE_EXPERT_ARBITRATION_RULES} from './experimental/own-resource-expert-arbitration.mjs';
export {tentativePeerResourceAlternative,TENTATIVE_RESOURCE_ALTERNATIVE_RULES} from './experimental/tentative-peer-resource-alternative.mjs';

export {createOwnSocialAccessExpectation,SOCIAL_ACCESS_RULES} from './experimental/own-social-access-expectation.mjs';
export {tentativeSocialAccessAlternative,SOCIAL_ACCESS_ALTERNATIVE_RULES} from './experimental/tentative-social-access-alternative.mjs';

export {createOwnSocialCustodyRelation,positiveCustodyRelation,observedCustodyChanges,SOCIAL_CUSTODY_RELATION_RULES} from './experimental/own-social-custody-relation.mjs';
export {tentativeObservedCustodyInquiry,OBSERVED_CUSTODY_INQUIRY_RULES} from './experimental/tentative-observed-custody-inquiry.mjs';

export {tentativeObservedCustodyApproach,OBSERVED_CUSTODY_APPROACH_RULES} from './experimental/tentative-observed-custody-approach.mjs';

export {createPrivateOpportunityIntention,OPPORTUNITY_INTENTION_RULES} from './experimental/private-opportunity-intention.mjs';
export {appraiseOpportunityFeasibility} from './experimental/opportunity-feasibility-appraisal.mjs';
export {createPrivatePersonalPurpose} from './experimental/private-personal-purpose.mjs';
export {createOwnDelayedEffectMemory,DELAYED_EFFECT_RULES} from './experimental/own-delayed-effect.mjs';
export {createDelayedEffectModule} from './experimental/own-delayed-effect-assembly.mjs';
export {appraiseTemporalCare} from './experimental/temporal-care-alternative.mjs';
export {appraiseVisibleDelayedRelief,VISIBLE_DELAYED_RELIEF_RULES} from './experimental/visible-delayed-relief.mjs';
export {visibleReliefWindow,qualifyVisibleReliefContinuity} from './experimental/visible-relief-continuity.mjs';
export {createPrivateHypothesisArchive,HYPOTHESIS_ARCHIVE_RULES} from './experimental/private-hypothesis-archive.mjs';
export {createHypothesisArchiveModule} from './experimental/private-hypothesis-assembly.mjs';
export {appraiseArchivedReliefInquiry,ARCHIVED_RELIEF_INQUIRY_RULES} from './experimental/archived-relief-inquiry.mjs';
export {createOwnTimeToEffect,TIME_TO_EFFECT_RULES} from './experimental/own-time-to-effect.mjs';
export {createOwnTimedExpertWindow,TIMED_EXPERT_WINDOW_RULES} from './experimental/own-timed-expert-window.mjs';
export {createTimedExpertModule,TIMED_EXPERT_ASSEMBLY_RULES} from './experimental/own-timed-expert-assembly.mjs';
export {createOwnTimingRepresentations,createTimingRepresentationsModule,TIMING_REPRESENTATION_NAMES} from './experimental/own-timing-representations.mjs';
