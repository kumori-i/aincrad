# Reuse the genome's own predictive-representation expert selection

First calibration site showed the body-specific expert beat a motor-only
estimate but did not beat a simpler perceived ground and waypoint appearance
estimate on matched covered labels. Rather than choose one abstraction
globally, apply the already implemented categorical expert judgment to the
initial segment only, one prediction per actually completed action. Four
categorical predictors: percept (motor+felt ground+visible waypoint
appearance, >=4 separate earlier action events, >=2 targets, >=80% consistent),
strict context model, independent directional/regional alternative, and
motor-only (same evidence minimum). Percept is the default comparison; a
different representation becomes preferred only after >=4 individual earlier
physical calibrations and more correct with no greater wrong count.
Abstention remains neither correct nor error. Do not use outcomes from
another actor or train from task rewards. Audit separately on all original
and new preselected habitats; publish all nulls and errors. Native current
option ranking remains shadow until there is a specific feasible alternative
and a prior-independent comparison.
