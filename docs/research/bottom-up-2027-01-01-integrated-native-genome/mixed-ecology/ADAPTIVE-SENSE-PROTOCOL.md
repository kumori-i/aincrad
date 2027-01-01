# Adaptive local observation cadence

The actual site-0 high-rate sensory replay showed many more
moving-body observations and much lower position error at
shorter observation intervals; fixed continuous extrapolation
did not help consistently. Test a small portable-style
attention rule as an observational calibration, not a new
actuator or world rule.

Start at a base 60 native ticks (1s). When an actual sampled
local frame contains a moving appearance or a same-observed-
identity position change, use the 15-tick (0.25s) cadence for
the next 120 ticks (2s), extended only by further sampled
movement. Otherwise return to base cadence. This uses no
future samples, species, scene coordinates beyond the local
view, memorized motion target, goal or reward. Missing objects
are not evidence of motion. Retain at most 64 actual previous
visible observations per actor/scope. Reset on scope changes.
Do not inspect skipped frames to decide whether to sample.

Replay the actual site-0 local sensor stream (calibration) and
a separately acquired site-1 ordinary local sensor stream
(independent habitat replication), unchanged ordinary behavior
and all ranks withheld. Compare actual sample counts and moving
animal forecast coverage, the unchanged motion-continuity
predictor's errors at common current observation points with
fixed 0.25/1s rates, and any tradeoffs. No action or original
memory authority; do not tune timing from result. Motion
detectable only when sampled, so missed rapid events matter.
