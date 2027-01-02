# Aincrad DNA — v0.3.0 (research)

A shared **learning mechanism**, not acquired knowledge or a collection of solutions. Aster and Mira should receive the same process for turning experience into useful behavior, while their memories develop independently. The long-term goal is to move this mechanism to unfamiliar virtual worlds without transferring knowledge of Ozark, Minecraft, food sources, recipes, or task-specific objectives.

**This is an initial portable core plus opt-in research extensions, not a complete learning architecture.** It is a research-only package; it has no production imports, no live save migration, and no app-default changes.

## Genome and individual development

[Genome manifest](genome.json) is the versioned, readable definition of shared inherited modules, available ports, initial state and fixed parameters. It remains a descriptive manifest, but the opt-in [declarative developmental assembly](experimental/modular-developmental-genome.mjs) now provisions explicitly named, dependent private modules for each individual. The stable entry point is unchanged. Host body, sensory and action adapters provide actual local observations and physical receipts; the DNA mechanisms determine how individual experience becomes knowledge and influences optional decisions. The genome has no acquired memories or pretrained weights. A fresh individual starts with empty learned state. A future binary representation would only be packaging, not a different learning mechanism.

### The architecture at a glance

```text
Shared inherited genome (mechanisms, not learned knowledge)
    World/body/senses -> own and observed experience
         -> private memory and prediction -> regulation/curiosity
         -> optional judgment among physically feasible actions
         -> physical consequence -> experience
```

Start with these three files:

* [Genome manifest](genome.json): the shared inherited definition and five ports.
* [Experimental exports](experimental.mjs): usable research mechanisms, including the [developmental lifecycle](experimental/developmental-genome.mjs) and newer [module composer](experimental/modular-developmental-genome.mjs).
* [Capability index](capabilities.json): evidence and limitations for each quality. An individual's remembered experience, associations and skills are **not** written into these inherited files.

The current research package uses structured associations and individual private memories, not a developed neural network. Numerical internal regulation and social perception are functional mechanisms, not evidence of subjective human emotions.

### Recently verified research

| Learning quality | Evidence and boundary |
| --- | --- |
| Learning from observed peer outcomes | [Matched native causal test](../docs/research/bottom-up-2026-12-31-peer-inquiry-holdout/RESULT.md): Mira grasped an object of a cue she had never acquired before, using witnessed peer custody and her own earlier grasps on other cues; acquisition 3.32 simulated seconds sooner than both controls. No imported peer motor label or persistent later reuse yet. |
| Social motion recognition | [Fresh holdout](../docs/research/bottom-up-2026-12-31-local-contact-senses/HOLDOUT-RESULT.md): 438 previously invisible peer-motion samples recovered across two areas, 35/36 correct complete local recognitions, one abstention. [Live initial test](../docs/research/bottom-up-2026-12-31-local-contact-senses/live-radial/RESULT.md) recognizes a tentative ongoing spatially anonymous grasp before its completion, no changed action. |
| Anticipation and belief uncertainty | [Live delayed social observation](../docs/research/bottom-up-2026-12-31-peer-anticipation/live-social/RESULT.md) retained Aster's wrong tentative expectation until he saw the same object's later custody. Own learning had independently revised his current forecast; the observation is not proof of a causal belief change or empathy. |
| Longer individual association memory | [Compact consolidation](../docs/research/bottom-up-2026-12-31-native-consolidation/README.md): 64 recent exact records plus a bounded 128-key archive of compact earlier associations. After memory filled in one stable native trace, 22% lower forecast error and 56% lower serialized archive size. A [live native replay](../docs/research/bottom-up-2026-12-31-native-consolidation/LIVE-RESULT.md) confirmed actual individual archive formation and lower forecast error, without changing choices. [Reliability stress](../docs/research/bottom-up-2026-12-31-native-consolidation/adaptive/README.md) shows why obsolete knowledge must be treated cautiously. |
| Genome assembly | [Declarative component parity](../docs/research/bottom-up-2026-12-31-modular-genome/RESULT.md): private per-individual instances, explicit dependencies and identical native live behavior/own learning. [Integrated native calibration](../docs/research/bottom-up-2027-01-01-integrated-native-genome/RESULT.md) exercises these private learning, sensory, regulation and memory components simultaneously without changing ordinary choices, not new intelligence. |

[Fresh integrated panel](../docs/research/bottom-up-2027-01-01-integrated-native-genome/FRESH-RESULTS.md): four unfamiliar ordinary Aincrad starts, 707 contacts, 53 optional proposals. The [first preregistered active comparison](../docs/research/bottom-up-2027-01-01-integrated-native-genome/SELECTED-RESULT.md) let Mira use her own conflicting learned expectations to acquire an object 5.25 simulated seconds earlier. [Context appraisal](../docs/research/bottom-up-2027-01-01-integrated-native-genome/CONTEXT-APPRAISAL.md) binds her existing numerical surprise to personally experienced contexts; read-only, not a new action priority. The [live native context adapter](../docs/research/bottom-up-2027-01-01-integrated-native-genome/context-live/RESULT.md) verified private attribution and one eligible optional gate with no changed choices.

[Private lifetime history](experimental/lifetime-history.mjs) separates a continuing individual's historical factual associations from the body's retired action scope. An [actual native lifecycle boundary fixture](../docs/research/bottom-up-2027-01-01-integrated-native-genome/lifetime-boundary/RESULT.md) retained 50 distinct own associations across collapse, external rescue and recovery. Old action receipts remained invalid. [Actual autonomous continuation after the controlled recovery](../docs/research/bottom-up-2027-01-01-integrated-native-genome/lifetime-continuation/RESULT.md) showed lower diagnostic forecast error for historical own evidence on four of seven qualified outcomes and equal error on the other three. Subsequent choice influence and save/restart persistence are not established.

[Private admission memory](experimental/admission-memory.mjs) distinguishes whether a motor can begin from its actual physical consequence. A [native audit](../docs/research/bottom-up-2027-01-01-integrated-native-genome/admission-learning/RESULT.md) recovered 92 exact no-work refusals without importing their result-code meanings and identified 23 existing optional alternatives. The [matched first gate](../docs/research/bottom-up-2027-01-01-integrated-native-genome/admission-learning/CAUSAL-RESULT.md) replaced a zero-work refusal with admitted grasp and an exact paid nondetachment, giving the individual evaluable physical feedback.

[Movement-aware reach proof](experimental/reach-envelope.mjs) combines fresh local observations and a conservative host speed bound instead of assuming the body must remain stationary. In [new actual matched native sensing replays](../docs/research/bottom-up-2027-01-01-integrated-native-genome/motion-custody/RESULT.md), both historical-choice grasp outcomes qualified with the additional observations; the original old trace remains unknown. No new predictor or choice authority is enabled.

[Motion-sensitive observation cadence](experimental/adaptive-cadence.mjs) allocates local sampling according to actual sampled motion. In [two ordinary habitat sensing replays](../docs/research/bottom-up-2027-01-01-integrated-native-genome/mixed-ecology/ADAPTIVE-SENSE-RESULT.md), it used 28% and 44% fewer local samples than continuous high-frequency sensing, with close moving-body forecast coverage. The [actual adaptive port replay](../docs/research/bottom-up-2027-01-01-integrated-native-genome/mixed-ecology/ADAPTIVE-LIVE-RESULT.md) made 2160 versus 3840 additional local perception calls without changing original behavior. No choice authority or whole-simulation speed claim.

[Ambient observation memory](experimental/ambient-change-memory.mjs) retains privately observed count changes next to visible mobile bodies without assuming cause, actor, motor or food value. The portable core exactly reproduced the three native observational audits. A separate opt-in inquiry used this memory to change a real contact choice; the first grasp did not detach, but subsequent independent material acquisition and water relief occurred earlier in the matched active run ([result](../docs/research/bottom-up-2027-01-01-integrated-native-genome/ambient-contact/RESULT.md)). A route comparison was null. No rank in the portable core.

[Directed visual prefix extraction](experimental/directed-prefix.mjs) complements local radial observations; the existing own-motion recognizer interprets continuous visible hand motion using only the individual's earlier paid motor examples. [Observed motor/source memory](experimental/observed-motor-source-memory.mjs) preserves a tentative source-change association until an actual optional action is possible. In the [native matched peer inquiry](../docs/research/bottom-up-2027-01-01-integrated-native-genome/directed-live/RESULT.md), Mira retained an observation of Aster’s movement for 56.45 simulated seconds and her own successful new-source-instance pull occurred 32.17 seconds earlier than ordinary control. Later source-specific bodily relief was later, not sooner; this proves a physical social-learning choice, not overall survival improvement. Neither portable module supplies task/food labels or directly ranks native actions.

[Tentative own procedure transfer](experimental/tentative-body-transfer.mjs) uses earlier own source/sample/body consequences to offer an uncertain hypothesis for a distinct similar-looking source. In the [matched repeated-source native trial](../docs/research/bottom-up-2027-01-01-integrated-native-genome/partial-live/RESULT.md), the individual's earlier bodily evidence caused Mira to acquire and sample a new matching material instance and recognize sustained hunger/energy relief 7.47 simulated seconds sooner than ordinary control. The core returns evidence, not a choice, task reward or guaranteed food knowledge.

[Interrupted material lineage memory](experimental/interrupted-lineage-memory.mjs) preserves actual own origin, release, sampled visual continuity, reacquisition and later sample/body feedback as an explicitly interrupted experience. [Exact actual native replay](../docs/research/bottom-up-2027-01-01-integrated-native-genome/material-lineage/RESULT.md) qualified five paths and seven bodily feedback receipts, including the first socially discovered piece's earlier source ancestry. No hidden continuity or imposed shorter recipe is assumed.

These remain research checkpoints. The controlled causal result is limited to its demonstrated opportunity; a successful perception/forecast alone is not a demonstrated behavioral skill. No production/default save behavior has been changed.

## Where each quality belongs

[Capability index (machine-readable)](capabilities.json) is the authoritative inventory: capability ID, status, actual implementation, evidence, strongest established finding, and limitation. A discovery is not automatically promoted to a universal mechanism. The following are the major divisions.

| Layer | Code or status |
| --- | --- |
| Shared DNA | [Experience learner](experience-learner.mjs) — individual firsthand outcomes, contextual associations, revision, and conservative reuse. |
| Experimental curiosity | [Opt-in entry point](experimental.mjs): context-aware novelty and a selective retry heuristic using the actor-owned paid outcome ledger. Not active by default. |
| Sensory/physical adapter | [Relation adapter](adapters/relation.mjs), [exact outcome validation](adapters/relation-evidence.mjs); supplies one demonstrably tested representation of physical observations, not world knowledge. |
| Individual learned memory | Created empty per actor by the core; bounded 64 recent outcome records and separate session-local tried-target history; optional compact personal archive is a separate experimental layer, not shared knowledge. Native world currently persists different, validated individual memory via [discovery state](../src/discovery-state.js) and [save boundary](../src/ozark-save.js). No seed memories or shared acquired knowledge. |
| Innate body, drives, sensory and action interfaces | Authored native scaffolds: [biology](../src/biology-config.js), [interoception](../src/interoception.js), [perception](../src/perception.js), [primitive config](../src/discovery-config.js), [cognition](../src/cognition.js). These are not yet extracted into the portable core. |
| Curiosity, exploration, social observation, sequences | See the capability index for source and restricted evidence. Verified standalone/native-lab findings are distinct from null opportunity results. The experimental dependency module now preserves the specific tested continuation behavior; other abilities are not integrated into the portable core. |

## Public interface

```js
import { createExperienceLearner, relationAdapter } from './dna/index.mjs';

const aster = createExperienceLearner('aster', relationAdapter);
const mira = createExperienceLearner('mira', relationAdapter);

// Host supplies its own current, already feasible optional menu and local
// observations. This returns an index into that same menu, not an action
// execution or a new destination. Use only after bodily/safety priorities.
const choice = aster.choose(menu, visibleObjects);

// After actual execution, the host supplies the canonical acted receipt.
// The adapter admits only an observed paid outcome with exact provenance.
aster.receive(completedReceipt);
```

The example is a wiring illustration, not an executable recipe or integrated game. Every individual must receive its own canonical observations and paid completed receipts. The package exports no action executor. Inputs cannot include the engine's hidden laws, future results, preassigned correct actions, or another actor's private knowledge. A trusted host adapter must attest actor, scope, completion, paid cost, and visible outcome; this is not a security boundary against malicious host code. The supplied geometry adapter is byte-identical to the frozen, matched relational experiments. It distinguishes a real relation change from an exact unchanged observation, abstains for ambiguity, and does not read hidden rules.

The generic mechanism has no world name, food definition, motor list, pretrained weights, recipe, agent identity baked in, task reward, or hidden target injection. It remembers outcomes keyed by the adapter's perceptual context and the agent's chosen motor. Later contradictory firsthand evidence supersedes earlier expectations. Only a currently offered distinct untouched target can receive a bounded near-tie preference. A score gap of at least 1.5 preserves host priority; if the host's first choice is already supported by own memory it is preserved. Host scores themselves remain host policy, not learned. The public API accepts a trusted adapter, not a callback from an untrusted model or observation. Store one learner per actor incarnation/session. A new learner starts empty. The 64 retained records are bounded, but the separate tried-target set grows during its session; no persistent-memory API is defined yet. This limitation needs a bounded identity/epoch retention design before production.

### Experimental dependency interface
```js
import { createDependencyLearner, relationalDependencyAdapter } from './dna/experimental.mjs';

const dependencies = createDependencyLearner('aster', relationalDependencyAdapter);
// Receive only canonical completed receipts, including attested movement.
dependencies.receive(completedReceipt);
// No execution: candidates use the host's existing optional menu and knowledge.
const offers = dependencies.opportunities(menu, visibleObjects, singleStepChoice, ownOutcomeRecords);
```

A host adapter owns its actual sensing, action execution, receipt proof, context signature, observed after-key, entity equality and local site representation. The core does not import host geometry or know a specific motor name. It can remember a two-action dependency with a shared observable anchor; more general planning is not established. Keep urgent bodily priorities outside this optional gate. Refer to [verification and adapter boundary](VERIFICATION-0.3.md) before using another host.

## Verification and advancement rules

```sh
# In the full research checkout; no npm install, model service or GPU needed.
cd dna
npm test
```

Tests validate the index links, per-actor memory, provenance binding, contrary outcomes, mask/abstention, defensive copies, and decisions against the frozen learner on the same paid observation stream. That is extraction parity, **not a new causal experiment**. The core unit test uses a non-geometric synthetic sensor adapter as a contract fixture, not a second independently demonstrated world. Individual past skills are deliberately not copied here. Core-only unit tests can run from a copy of this package (`node tests/core.mjs`); full parity and index verification require the repository's frozen evidence folders.

When adding or changing a capability:

1. Give it a stable ID in the index; identify whether it is supplied biology/behavior, learning code, or acquired state.
2. Preserve the exact tested source, protocol, controls, decisions and null cases as an immutable research checkpoint. Keep observed results separate from private engine truth and task rewards.
3. Use status explicitly: `authored-native` (designed capacity/drive), `native-scaffold` (designed learning path/state, not proof of general behavior), `portable-research-verified` (extracted implementation with restricted matched evidence), `research-verified` (causal research result with stated limitations), `research-diagnostic` (observation, no causal transfer), `research-null` (test found no qualifying proof), or `not-demonstrated`.
4. Promote to portable code only with reproducible evidence and adapter isolation. Retain old checkpoints; don't silently alter selection thresholds or erase nulls.
5. Native integration is separate and must preserve bodily authority, save safety, entry point and supported-platform validation. General cross-world learning requires a new independent environment and preregistered assessment.

The context-aware curiosity experiment now produces actual firsthand dependency records, but it also generates many unproductive retries. The [selective-curiosity follow-up](../docs/research/bottom-up-2026-12-29-selective-curiosity/README.md) reduced futile retries and increased dependency discoveries by using own prior motor outcomes. This is now an opt-in research extension, not a production policy. A [travel-retention audit](../docs/research/bottom-up-2026-12-30-travel-retention/README.md) identified genuine new-area continuation opportunities. Matched [calibration](../docs/research/bottom-up-2026-12-30-travel-continuation/README.md) and [fresh holdout](../docs/research/bottom-up-2026-12-30-travel-holdout/README.md) tests verified the specific second action in all 163 qualifying trials across 256 matched trials; 93 had no gate. The [v0.3 dependency learner](experimental/dependency-learner.mjs) now separates this specific experience-to-dependency rule from the [relational adapter](adapters/relational-dependency.mjs) with exact replay parity in both panels. The opt-in [continuation gate](experimental/continuation-gate.mjs) only reorders existing choices within its verified constraints. The holdout had fewer total physical changes, so the local advantage is not a global efficiency claim. See [v0.3 verification](VERIFICATION-0.3.md) and [v0.2 verification](VERIFICATION-0.2.md). The first [independent joint-host experiment](../docs/research/bottom-up-2026-12-30-actuator-host/README.md) reused the unchanged stable experience learner with 128 matched trials and a new sensor/receipt adapter. This is restricted one-step cross-host learning from blank state, not acquired-skill transfer, generalization to arbitrary worlds, or third-party integration. Social teaching, self-directed planning, autonomous communication and broad cross-world generalization remain research goals, not shipped DNA.

The native [typed physical outcome study](../docs/research/bottom-up-2026-12-30-native-custody/README.md) adds custody acquisition to the research ledger separately from material detachment, with two matched successful uses in ordinary Aincrad. It is indexed in the genome manifest as research-only, not an active stable module.

### Pending sample-time body episodes

The opt-in `createPendingBodyEpisodeMemory` accepts individual,
host-attested acquisition and sample evidence while the direct proof
is present, then joins independently attested later bodily feedback.
It retained two additional actual delayed water-relief relations after
raw continuity gaps, matching all 86 ordinary links. See
[actual research result](../docs/research/bottom-up-2027-01-01-integrated-native-genome/pending-capsule/RESULT.md).
It stores bounded individual evidence, not innate food knowledge or
a decision policy.

### Compose independently learned material effects

The opt-in `composeMaterialHypothesis` combines an own paid physical
acquisition link with earlier own bodily effects of matching material
acquired using a different path. Requires distinct material/ingestion
identities, earlier observations only, no direct known whole path
or adverse material evidence; uncertain, no choice authority. In
[one matched native gate](../docs/research/bottom-up-2027-01-01-integrated-native-genome/composition-live/RESULT.md)
this led to a held-material sampling option and actual relief 23.65s
earlier. Both agents ended at the same coarse hunger/energy states.
The world still attests actual physical receipts and bodily effects.

### Forecast one's own changing body

The opt-in `createOwnBodyForecast` projects only host-attested
qualitative sensations from an individual's own life. It learns a
categorical forecast 30 simulated seconds ahead, including previously
unseen values, from completed firsthand observations. In three fixed
native habitats the simpler same-state history improved forecast
accuracy over persistence and a learned general-rate model. See
[portable verification](../docs/research/bottom-up-2027-01-01-integrated-native-genome/interoceptive-portable/RESULT.md).
The port supplies probabilities, not a direction to act; no policy
or production default is enabled.

### Distinct own bodily surprise

The experimental `createOwnBodySurprise` observes exact, attested
own-body forecast resolutions. Overlapping forecasts may describe
one change; the observer records a single new known unexpected
transition or previously unknown state at its observed onset, with
bounded numerical unexpectedness and no causal assignment. The
[native live and independent replay](../docs/research/bottom-up-2027-01-01-integrated-native-genome/body-surprise/HOLDOUT-RESULT.md)
verified actual distinct events. Surprise-driven sensing bursts and
memory reweighting were not consistently superior, so neither is
activated. The signal is not a reward, emotional feeling, or
decision policy.

### Compose a longer procedure across a loose intermediate state

The opt-in `createOwnLooseProcedureMemory` links an individual's
attested physical creation of a loose successor with later own
custody, actual sample and bodily feedback. The remembered primitive
names come from the paid experience, not from an inherited recipe.
[Two ordinary native research habitats](../docs/research/bottom-up-2027-01-01-integrated-native-genome/loose-procedure/SECOND-RESULT.md)
produced five conservative full paths and live read-only associations.
Endpoint continuity is explicitly uncertain; intervening peer
handling can make even an exact endpoint connection ambiguous.
The authored loose physical affordance is separate from this genome
mechanism. The module supplies bounded evidence only, no choice
authority or normal-game activation.

### Learn readiness and possible preparation

The opt-in individual memories project whether an action is likely to be
available in a sensed own body state (createOwnReadinessMemory), and how a
paid previous operation changed a numerical body state
(createOwnStateTransitionMemory). The state and actual outcomes are observed
through the host, and the relationship is learned from distinct past own
targets; no motor-specific capacity or transition mapping is passed in.
composeStatePrerequisites connects the two hypotheses: an already permitted
action might change a blocking state to one in which the next action was
previously available. The modules supply evidence and tentative alternatives,
not instructions to release an item or guaranteed physical success.
[Three native habitats and live matched shadow](../docs/research/bottom-up-2027-01-01-integrated-native-genome/readiness-prerequisites/RESULT.md)
verified the learned projections. A self-maintained goal and causal full-path
improvement are still unproven; production and normal-game defaults unchanged.

### Retain and revisit a self-experienced opportunity

createOwnOutputContinuity stores the individual's own witnessed physical
successor as compressed sampled visible/held/unknown states, independently
of whether a peer is visible. Returning to a known object is not enough to
assume the agent perceived it continuously.
[Longer fixed native life](../docs/research/bottom-up-2027-01-01-integrated-native-genome/own-output-continuity/RESULT.md)
revealed a natural paid grasp and sample 1,212 simulated seconds after
origin, with conservative receipt-linked bodily relief, no memory
intervention or claim that native policy intended this.

deriveOwnOutputRelevance connects earlier private paid custody and
independent body evidence to a current witnessed output.
formLearnedOutputGoal and queryLearnedOutputGoal can preserve a tentative
next motor learned from distinct earlier personally useful outcomes,
after a verified acquisition. [Sequential matched experiment](../docs/research/bottom-up-2027-01-01-integrated-native-genome/learned-output-goal/RESULT.md)
causally changed a later actual decision, but the sample was refused
because of digestive record saturation, not physiology at physical
capacity. No completed goal advantage, no action dispatch in the portable
functions, and no normal-game activation. Separate actual body physics
from accounting resources before further learning tests.

[Own local sensory transition](experimental/own-local-transition.mjs) learns a bounded reversible association between a personally observed feature and the agent's own local ambient sensation. Native Mira encountered a new opt-in physical rock recess twice without an instructed shelter action, remembered two reversible transitions and correctly forecast the second visit's conditions before its feedback; withheld shadow had no records. The host's roof geometry and climate are not DNA, and learned associations are private individual memory. This does not grant action authority or prove shelter-seeking. [Evidence](../docs/research/bottom-up-2027-01-01-integrated-native-genome/thermal-recess/live/RESULT.md).

[Learned ambient intention](experimental/learned-ambient-intention.mjs) separates an innate thermal need from experience about how to address it. A prior actor-owned sensory association can suggest a visible destination using a host-supplied observation; bounded continued stationary care requires actual earlier bodily easing and current matching sensations. Mira's first matched return and six paid waits demonstrated this. The module cannot authorize actions, and contains no shelter coordinates or feature type. [Evidence](../docs/research/bottom-up-2027-01-01-integrated-native-genome/thermal-choice/RESULT.md).

[Own paid ambient effect memory](experimental/own-ambient-effect.mjs) retains private measured stationary bodily effects conditioned on a locally seen feature, body category, and actual sensed environment, with contradictory-effect abstention and distinct-feature evidence required for generalization. Live matched native care produced 50 records and 49 earlier-evidence forecasts, using neither peer-private data nor task rewards. Constant physical easing does not beat a last-paid-delta baseline.

[Own ambient persistence](experimental/own-ambient-persistence.mjs) keeps testing a personally learned context only while earlier own paid easing and current body/ambient gates agree. In the native feedback trial, Mira continued past the authored six-wait cap, made 44 further paid waits, then resumed ordinary sampling when her thermal warning resolved. No preset number chose the stopping point, although the innate warning/care gates and native actions remain supplied. [Matched evidence](../docs/research/bottom-up-2027-01-01-integrated-native-genome/adaptive-ambient/RESULT.md).

[Private tentative custody-motion memory](experimental/bind-visible-custody-motor.mjs) combines an observer's own calibrated motor recognition with a visible peer custody transition, including a physically resolved competing source where all alternatives remain unchanged. It stores only tentative visible evidence, separate from individual firsthand skill. In independent native richer-site shadow holdouts four actual live associations were correctly verified and four abstained; one described a technique the observer had not yet successfully performed on that visible cue. No peer private action/body labels, decision authority, learned moral label or causal application claim. [Evidence](../docs/research/bottom-up-2027-01-01-integrated-native-genome/rich-social-holdout/RESULT.md).

[Observed sample inquiry](experimental/observed-sample-inquiry.mjs) lets an observer's visible peer sampling support a native optional trial of another currently held, previously unfamiliar same-cue object. It does not infer edibility, peer relief or a task-specific reward. Independent matched native trials caused two earlier personal samples, one with actual water relief following a paid unsuccessful control pull, another with actual hunger and energy relief but an initially refused control inspection. The exported selector has no direct action authority and ordinary defaults remain unchanged. [Evidence](../docs/research/bottom-up-2027-01-01-integrated-native-genome/social-sampling/fresh-holdout/RESULT.md).

[Visible-location familiarity](experimental/visible-location-familiarity.mjs) tracks only an individual's personally observed feature identity, location, continuity and near encounter history. It does not assign meaning or route knowledge. The [spatial novelty comparator](experimental/spatial-novelty-arbitration.mjs) uses the deterministic portion of the existing native unfamiliar-route score, with later host verification of ordinary movement and preservation of known useful or bodily-priority choices. In two independent native habitats, Aster independently tried previously unvisited visible locations, completed paid movement, and learned a reversible wind change; neither matched control acquired that association in the 600s horizon. [Causal evidence](../docs/research/bottom-up-2027-01-01-integrated-native-genome/spatial-familiarity/novelty-causal/RESULT.md). This is a generic opportunity-awareness and curiosity mechanism, not a learned shelter category, proof of optimal decisions, or a guarantee of later reuse. The two modules are optional, exactly frozen, with no action authority or normal-game activation.

[Independent feedback-directed bodily care](../docs/research/bottom-up-2027-01-01-integrated-native-genome/diverse-ambient/RESULT.md) replicated the earlier own paid easing mechanism: Aster continued seven more paid waits past the fixed six, with 2.8 points of actual reduced cold strain, then ordinary thirst care took priority. The endpoint did not establish superior survival; later bodily and activity differences confound it.

[Private peer-visible location visits](experimental/peer-visible-location-visit.mjs) records a co-visible other's continuous approach to a currently visible feature while the observer remains outside. It interprets only observed geometry, not the peer's private action, goal or benefit. Two fresh independent native lives contained five such verified observations and three distinct observer/location combinations with later native planner routes. [Read-only evidence](../docs/research/bottom-up-2027-01-01-integrated-native-genome/peer-spatial-interest/GENERIC-RESULT.md). A separate peer-directed near-tie decision candidate had no eligible choices in those lives; no social-action effect or default activation is claimed.

The actual exported spatial familiarity and peer-observation modules
can be instantiated together by the existing modular developmental
factory with independent actor-specific lifetimes. A targeted assembly
fixture verifies that one agent's firsthand approach and the other's
observed visit remain separate, and a new epoch begins blank without
resetting the other agent. [Assembly test](tests/spatial-memory-assembly.mjs).

[Private selected-location inquiry history](experimental/own-location-inquiry-history.mjs) removes the experimental one-choice life limit while retaining bounded, individually attested previous choices distinct from actual arrival or outcome. Updated native research produced two different personal exploration choices by Mira in one continuous life and a later learned return with actual bodily easing after additional firsthand context experience; an independent longer habitat offered no qualifying second opportunity. [Evidence](../docs/research/bottom-up-2027-01-01-integrated-native-genome/spatial-familiarity/repetition/recovery-protection/RESULT.md).

[Own ambient-axis hypotheses](experimental/own-ambient-axis-transfer.mjs) retain actual personal reversible sensory changes before predicting a future single component. Exact context is preferred; same-identity changed-context hypotheses remain tentative, cross-feature inference requires distinct consistent evidence, contradictions abstain. In a native replay one actual pre-entry prediction of wind becoming calm was verified later (shared matched history, not two independent outcomes); additional scored axes were also correct, but no across-identity generalization or new bodily value claim. [Evidence](../docs/research/bottom-up-2027-01-01-integrated-native-genome/ambient-axis-transfer/RECOVERY-V2-RESULT.md). Both new modules remain research-only, no default activation or inherited environmental knowledge.

## Combining independently learned knowledge
[Independent joint judgement](../docs/research/bottom-up-2027-01-01-integrated-native-genome/spatial-familiarity/broad-repetition/admission-combination/joint-effects/fresh-panel/RESULT.md) integrates an optional [world-neutral evidence comparator](experimental/own-evidence-dominance.mjs): actual admission and physical-effect experiences stay separate, but the actor can prefer a positively supported native alternative when its other admitted action has consistently produced no physical change. Aster independently replicated the resulting paid acquisition and later sampled the new owned object; verified water relief, not a reward supplied by the code. A separate [planned approach memory](experimental/own-planned-approach-memory.mjs) stores actual individual paths, earlier paid blockages and successes without treating past failure as an eternal rule. Neither module grants default decision or route authority.

[Shared observed-window prediction](experimental/own-observed-window-predictor.mjs) is an optional modular memory for complete, nonoverlapping personally sensed binary-event windows, rather than task rewards. Its [visibility-continuity numerical adapter](experimental/own-visibility-continuity-memory.mjs) learns the likely persistence of available information from private earlier perception. Two independent actual native lives reproduced 476 earlier live learning windows and 271 prospective menu predictions exactly with ordinary behavior unchanged. The same shared core supports forecasting personally witnessed physical changes based on earlier visible contact poses; there is no new action authority or copied peer skill.

The opt-in `own-intervention-information` module retains comparable private
sensory outcomes only after a paid own action genuinely finishes. It differs
from passive sensory forecasts and has no task reward or decision authority.
A separately scoped scene registry allows the developmental genome to assemble
and retire observer memory modules without sharing learned state across agents.
Both were verified in two independent native 900-second lives with exact
ordinary behavior and earlier-memory parity.

The optional own-place sensory recurrence module retains one complete
personally observed sensory exposure per distinct own place visit, with
entry visibility and time scope preserved. In a real 1800-second native
life Mira later recalled her own previous encounter location when evaluating
an existing move. Her body state did not permit choosing it. The mechanism
does not know the peer's hidden location, share memories, or rank options.

The optional sensory-expert judgment module learns private reliability of
generic candidate forecast representations from completed actual own
sensory outcomes, not task rewards. In a matched research case Aster's
earned reliability judgment vetoed a five-second pause that produced no
observed change, retaining his ordinary paid successful movement. Other
individuals may select differently. Policy ranks are not enabled by the
module, and broad predictive advantage is not established.

Tentative procedure transfer can retain an individually derived goal
after a trusted paid prerequisite. The portable goal helper confirms
current sensed output and relevant need, expires after sixty simulated
seconds, and withdraws on evidence revision or intervening own target
action. In the verified matched native case the goal saved Mira from
abandoning a possible acquisition: she tested the new source and
later sampled it for nourishment five more times through ordinary
learning. Motor names and source meaning are not part of the
portable retention logic; host adapters still control optional
menus, physiology and physical proof. This is opt-in research only.

Experimental private held-gesture memory develops its own bounded
library of paid numeric motion trajectories. It snapshots personal
examples at visible peer-gesture onset rather than supplying the
other actor's private action label, and abstains without sufficient
distinct own contrast. New live native tests and bounded portable
replay support learned recognition, not action ranking or a claim of
general visual intelligence. Host body-relative geometry and
individual memory are separate. The private scene state closes on
retirement and retains at most 64 own templates per scene.

The existing private expert-judgment module also supports categorical
predictions: compare earlier personally calibrated correct and
incorrect predictions while preserving abstention as a distinct
outcome. Select an alternative only if earlier own evidence improves
correct predictions without increasing errors. In four actual
native body-facing sensor variants, different individuals developed
different representation preferences, and adaptive recognition
improved over the raw coordinate model without external task
rewards or peer action labels. The stronger fixed normalized
representation still had higher coverage at a modest error cost.
No behavioral rank or default activation is implied.

The existing private planned-approach module now has an optional
[goal-access confidence learner](experimental/own-goal-access-memory.mjs).
A valid technique and its current physical accessibility are different
beliefs. The genome retains actual individually funded movement
outcomes, notices when repeated approaches fail to close distance to
a personally observed goal, and can return a tentative preference among
existing host-projected alternatives. Elapsed passive movement time is
not funded evidence. A new sighting or effective progress changes the
assessment; a previous blockage is not a permanent map rule. The
experimental factory opens the learner in each individual's own
actor/session/epoch/scene registry and closes it on retirement. Its
native adapter preserves prior bodily care and ordinary recovery. No
stable/default action authority or hidden target value, plan, or
nutrition labels are added; the capability index records the specific
verified native results and remaining limits.

The same optional planned-approach module now includes a
[private motor-feasibility learner](experimental/own-motor-feasibility.mjs)
and [shared-prerequisite inquiry](experimental/shared-prerequisite-inquiry.mjs).
The learner records what an individual actually financed and accomplished on
each observed route segment, not merely its requested destination or a
successful motor identity. It separates intentional propulsion, reached
waypoints, paid blockages and inconclusive episodes. A different planned
destination with the same first movement can be the same experiment;
earlier personal contextual evidence allows the genome to recognize that
bottleneck and sometimes propose a lower-cost genuine alternative. An
unfamiliar motor is an opportunity for bounded inquiry, not known success,
and negative evidence is local and revisable. The host continues to own
the current observed menu, body constraints, admission and physical
attestation; the portable preference has no standalone action authority.
Each individual's scene state is separate and closes on retirement.
The specific native outcomes, conservative abstentions and failed
comparisons are in the capability index and the research checkpoint.

Two additional read-only experimental helpers develop the physical
world model needed for plan-level judgment. The [paid-effort yield
memory](experimental/own-paid-effort-yield.mjs) retains actual useful
net change per financed effort separately from motor propulsion and
binary completion, including otherwise unresolved timeouts. The
[observed cue arrival expectation](experimental/own-sensory-arrival-expectation.mjs)
learns what a visible cue predicts about a later firsthand contact
sensation, using prior different target identities. The host attests
actual personal contact, never remote ground. Both were tested in
native Aincrad traces with earlier-only memory and independent static
habitats. Neither controls an action, supplies world semantics, or
claims an entire chosen route will satisfy an internal need.

The optional [observed-plan expectation](experimental/observed-plan-expectation.mjs)
composes those two learned memories over a currently observed plan.
It uses a predicted subsequent contact state only conditionally on
reaching the previous waypoint and reports unknown suffixes rather
than hidden physical access. It was verified on actual later paid
native segments in two read-only lives, with lower physical effect
prediction error than motor identity alone. No actual path guarantee,
goal reward, choice authority, or proof of improved long-term survival.

The optional [conditional goal continuation](experimental/conditional-goal-continuation.mjs)
helper compares a current candidate prefix and a hypothetical observed
continuation to the *same* present intermediate destination, rather than
pretending a short locally successful action satisfies the need. It
propagates uncertain arrival/contact state through the continuation and
never invents later terrain or an executable plan. The actual same
inherited cue/effort memories now open in an optional native individual
scene registry; all live forecast/state comparisons were exact.

The [physical discrepancy regulator](experimental/physical-discrepancy-regulation.mjs)
is a separate functional internal numeric state. It compares a positive
prior learned physical expectation to actually funded movement and
observed net effect in the current segment. Consecutive verified
mismatches raise temporary pressure; progress, different segment or
insufficient prior expectation resets it. The pressure is a tentative
reconsideration signal, not subjective frustration, a task reward,
evidence of a permanently failed skill, or standalone decision
authority. Default behavior remains unchanged.
