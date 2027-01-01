# Anticipating changes in one's own body

Immediate action episodes are often shorter than a change in a qualitative
sensation. Instead of treating an isolated action as the cause of a
change, independently test whether an agent can anticipate the future
condition of its own body from its experienced temporal patterns.
These are ordinary native private interoceptive observations at the
existing 10s sampling cadence. Use the first and second frozen
repeat-source sites, no world modifications and no action selection
changes. The second is a pre-existing fixed holdout; no selection based
on results. Freeze this model before the second trajectory is available.

At each observation predict each own qualitative body dimension at
30s in the future. Exclude activity (motor status), use no physiological
stock, hidden label, action, scheduled event, or peer state. Train only
from forecasts whose endpoint was observed strictly earlier than the
current query. Reset on actor, life epoch, gap or non-awake state; don't
combine lives. Censored initial dwell (no known preceding different
state) marked, not counted as a complete interval. Compare persistence,
general learned state change rate, same-state, same-state+dwell bin
(categorical observed tenure 1,2,3–4,5–8,9+ samples and whether entry
was witnessed), and same-state+dwell+previous distinct state. Fixed
prior .10, shrinkage mass 4, bounded 256 resolved observations,
directional gate >=3 observed distinct endpoints, >=.35 predicted
change and >=2/3 destination support; otherwise abstain. Report Brier
overall/changed/unchanged, actor-specific results, exact directional
choices, nulls and coverage. Overlapping horizons are correlated:
descriptive prospective evidence, not independent trials. This
does not claim causal attribution or prescribe a beneficial decision.
