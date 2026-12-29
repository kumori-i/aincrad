// Explicitly opted-in research extensions. Not used by the stable learning
// entry point or the native game. The ledger requires a trusted host adapter.
export {createContextNovelty} from './adapters/context-novelty.mjs';
export {selectiveScores,discountForVerb} from './experimental/selective-curiosity.mjs';
