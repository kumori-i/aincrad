# Predict the possible next sensation, not just whether it changes

The first two sites favored same-state likelihood over more detailed
dwell/history but did not reliably predict the direction of a change.
The next portable candidate is a categorical probability distribution
over the individual's previously observed values, with an explicit
unknown outcome. Freeze before third live habitat results are
available; use the two completed worlds for development comparison
and third fixed scene as holdout. No state ordering, meaning, task
reward, physiological stock or peer information. Use the exact same
ten-second body samples and 30-second resolved endpoints, strict
earlier-only training, same bounded 256 observations and no policy
activation. Prior probability of change .10 and shrinkage mass 4 as
in the previous model. The probability of keeping the current value
is one minus learned change probability. Conditional destinations
use prior changed endpoints with a uniform prior over previously
observed alternatives and an unknown bucket; condition further
on the current value. Compare persistence, general change/destination
and same-state change/destination. Score multiclass Brier, including
previously unknown endpoints; no future label vocabulary. A different
value may be proposed only with >=.60 absolute probability and >=3
earlier confirmed changes from current value to that value; otherwise
abstain. The direction gate is prospective and fixed, not tuned to the
third site. This is calibrated expectation, not action or cause.
