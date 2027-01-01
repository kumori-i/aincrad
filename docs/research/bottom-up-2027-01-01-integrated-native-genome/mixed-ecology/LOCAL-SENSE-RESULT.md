# Actual own local observation bandwidth in habitat 0

The observation-only 480s replay exactly reproduced all 48
original trajectory fields. 20,818 validation comparisons
passed. The additional local 0.25s observations (3840 frames
across both individuals) did not change decisions or the
original genome memory. These are direct locally visible
objects, independent of whether a peer was visible.

| Sampling interval | Frames with initial animals visible | Qualified moving-animal forecasts |
| --- | ---: | ---: |
| 0.25s | 2392 | 2225 |
| 1s | 600 | 551 |
| 2s | 298 | 274 |

The irregular ordinary decision menus in this site yielded
180 qualified moving-body forecasts. Finer actual observation
provides more local temporal evidence, though samples of the
same bodies are correlated, not independent lives. The
predictions here do not affect choices.

On common 288 moving-object forecast outcomes, position
persistence had zero error at the quarter-second rate
(the native object's last observed position was identical
at those particular common clock ticks), versus mean
squared error 544.47 at 1s and 1550.07 at 2s. This zero
is a timing property of the matched samples, not evidence of
perfect continuous perception. Learned mixture at 1s/2s
reduced those errors to 409.40/1191.81, but at 0.25s
was worse than persistence on those outcomes. At the
full 2225 moving-animal quarter-second forecasts persistence
MSE was 119.96 and mixture 135.91. Denser observations help
shorter-horizon availability; the mixture is not consistently
superior and must not be promoted as a universal motion model.

## Observable motion consequence, not an inferred emotion

Across both habitats, six qualified paid contacts with an
initially still animal-like body (all strike) were followed
by a visible moving state; one initially moving target
became still after inspection. This is a separate sensory
dimension from material detachment. In habitat 0, passive
4s continuously observed windows without own targeted
contact had four still-to-moving transitions, 118 unchanged,
five unknown (two actor-target identities). The contact and
passive windows are not randomized controls, and the same
bodies recur. Do not infer pain or causal force from these
associations. Context-specific onset forecasting was worse
than general motor forecasting in both habitats.

## Frozen adaptive cadence pilot

The separately specified observation cadence only increases
sampling in response to directly sampled visible motion or
position change. In the site-0 calibration it used 2770
versus 3840 fixed high-rate samples (27.86% fewer), produced
2206 moving-animal forecasts versus 2225 (99.15% of the count), and its
moving-animal position-persistence MSE was 120.21 versus
119.96 full rate. This is observational evidence only.
[Independent habitat-1 replay](ADAPTIVE-SENSE-PROTOCOL.md)
is frozen before its higher-rate observations; no parameter
tuning and no behavior influence.
