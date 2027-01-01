# Observation bandwidth of an unfamiliar moving body

Reproduce the first geometry-selected habitat (site 0,
480s, all ranks withheld) with additional local observation
logging only. Selection is fixed by panel order, not by
observed behavior. Each 15 native ticks (0.25 simulated
seconds), capture the actor's own current local visible
objects and own position/inventory using the existing
native perceptual interface, independently of whether a peer
is visible. Do not inject unseen world entities or true
movement variables. Never use these extra samples for
choice, physical predictions or new knowledge in the
original genome. Full original trajectory must reproduce.

Replay the frozen motion-continuity predictor at 0.25s,
1s and 2s observation intervals (downsampling the same
actual local frames). Report comparable continuous visible
object forecasts, actual moving and initial-animal subsets,
stationary versus velocity and earlier-own-error-weighted
mixture. For comparisons between rates, use only common
actor/target/tick forecast outcomes; report the coverage
difference as well. A missing object breaks a track, not a
failure label. The current moment never enters its own
forecast. No attempt to estimate unseen positions from
geometry. This tests sensing bandwidth and motion prediction,
not a new behavior or foraging skill.
