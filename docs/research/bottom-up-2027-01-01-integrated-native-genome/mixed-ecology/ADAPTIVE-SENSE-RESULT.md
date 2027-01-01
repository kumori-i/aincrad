# Adaptive attention sampling reproduced in both observed habitats

Both full-rate local sensory replays exactly reproduced their
48 ordinary behavior fields. The fixed adaptive scheduler
then saw only the actual frames it would have sampled.
5028 scope/behavior/replay assertions passed. Timing values
were frozen before the second habitat's high-rate observations.

| Habitat | Fixed 0.25s samples | Adaptive samples | Fewer samples | Moving-animal forecast counts (fixed / adaptive) |
| --- | ---: | ---: | ---: | --- |
| 0 calibration | 3840 | 2770 | 27.86% | 2225 / 2206 |
| 1 replication | 3840 | 2160 | 43.75% | 1548 / 1497 |

These are total coverage counts, not an assertion that every
individual forecast is the same. For moving-animal forecasts,
position-persistence MSE fixed/adaptive was 119.96/120.21
in site 0 and 77.22/79.69 in site 1. A fixed 1s observer
had MSE 597.03 and 383.96, and moving-animal forecast counts
551 and 399. The lower sample-frequency observer sees fewer
motion opportunities; the adaptive scheduler approaches
full-rate forecast coverage without sampling constantly.

On common actual moving-animal timestamps, high-rate
persistence had exact last-observed position (a property of
this native clock, not magical tracking); adaptive incurred
some error while fixed 1s incurred much more. Both the
learned mixture and linear extrapolation remain inconsistent
across horizons and are not promoted as general predictors.

The new portable experimental sampling module reacts only to
directly sampled observed motion and position change,
retaining a bounded recent local context. The timing policy
is a supplied development mechanism, not learned emotion or
attention experience. An [actual live scheduling replay](ADAPTIVE-LIVE-PROTOCOL.md)
is separately frozen to verify that skipped frames are not
accessed by the new port, and to measure actual additional
perception-call reduction. No whole-runtime speed, causal
choice benefit, or default integration claim.
