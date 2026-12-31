# Own-calibrated recognition with explicit open-set abstention

The fresh read-only holdout found one incorrect tentative motor
recognition (a peer grasp interpreted as pull when the observer
had never performed a comparable grasp). Restricting names to
closest known experience is not enough to distinguish unknown
behavior. Test a general corrective principle: a label is plausible
only within the observer's own experienced variation for that
label, not merely closer than other known classes.

Retain the original frozen motor recognizer, including its existing
maximum distance, margin, temporal and scope guards. A tentative label
needs at least two earlier distinct paid own events for that class.
Compute the largest nearest-neighbor same-class distance across
those events, with each event omitted from its own neighborhood.
The peer's nearest distance must not exceed that empirical bound,
up to machine comparison tolerance (1e-12). No calibration from
peer labels, fixed class-specific thresholds, known action lists,
or later own records. Expose the bound and own events. A smaller
bound can reject valid novel variation; coverage and wrong labels
must both be reported. This is exploratory on the previously
audited fresh trajectories, not independent holdout validation.
No native selection/knowledge change.
