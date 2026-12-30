# Aincrad DNA — v0.3.0 (research)

A shared **learning mechanism**, not acquired knowledge or a collection of solutions. Aster and Mira should receive the same process for turning experience into useful behavior, while their memories develop independently. The long-term goal is to move this mechanism to unfamiliar virtual worlds without transferring knowledge of Ozark, Minecraft, food sources, recipes, or task-specific objectives.

**This is an initial portable core plus opt-in research extensions, not a complete learning architecture.** It is a research-only package; it has no production imports, no live save migration, and no app-default changes.

## Genome and individual development

[Genome manifest](genome.json) is the versioned, readable description of the shared inherited modules, their available ports, known initial state and fixed parameters. It is deliberately descriptive at this stage, not an automatic brain assembler. Existing stable and experimental entry points remain unchanged. Host body, sensory and action adapters provide actual local observations and physical receipts; the DNA modules determine how individual experience becomes knowledge and can influence optional decisions. The genome has no acquired memories or pretrained weights. A fresh individual starts with empty learned state. A future binary representation would only be packaging, not a different learning mechanism.

## Where each quality belongs

[Capability index (machine-readable)](capabilities.json) is the authoritative inventory: capability ID, status, actual implementation, evidence, strongest established finding, and limitation. A discovery is not automatically promoted to a universal mechanism. The following are the major divisions.

| Layer | Code or status |
| --- | --- |
| Shared DNA | [Experience learner](experience-learner.mjs) — individual firsthand outcomes, contextual associations, revision, and conservative reuse. |
| Experimental curiosity | [Opt-in entry point](experimental.mjs): context-aware novelty and a selective retry heuristic using the actor-owned paid outcome ledger. Not active by default. |
| Sensory/physical adapter | [Relation adapter](adapters/relation.mjs), [exact outcome validation](adapters/relation-evidence.mjs); supplies one demonstrably tested representation of physical observations, not world knowledge. |
| Individual learned memory | Created empty per actor by the core; bounded 64 outcome records and separate session-local tried-target history. Native world currently persists different, validated individual memory via [discovery state](../src/discovery-state.js) and [save boundary](../src/ozark-save.js). No seed memories or shared acquired knowledge. |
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
