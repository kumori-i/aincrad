# Express the timing learner through the inherited genome lifecycle
The same tested timing module is instantiated through the shared
`createModularDevelopmentalGenome` opt-in factory, rather than being
constructed by the runner's arbitrary per-actor map. Its scene registry
retains only the individual's private observations across that same
lifetime and scene, with actor/session/epoch guards and retirement at
scope replacement. Unit checks verify no learned state inherited from
another individual or new epoch, and same-scene return within a living
individual preserves its own timing memory.
Native test: exact same 74275 calibration and direct read-only live
instrumentation, change only timing memory construction and ownership.
No dispatch or policy influence. Require exact native and new timing
streams, independently replay live timing and care evidence, normalize
only validated random final world UUID. Default option absent.
