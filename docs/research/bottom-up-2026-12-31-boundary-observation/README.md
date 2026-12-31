# Boundary-safe remote observation in the native research host

The original frozen intention holdout site3 aborted in both modes after
the 120s progress marker with the exact same RangeError: Outside approved
Ozark sample-center bounds. The original result is retained separately
at bottom-up-2026-12-31-intent-holdout/original-panel-results.json.
This addresses a host sensing bug and does not rewrite that failure.

Remote nearby observations checked only their center against the approved
sample-center rectangle; ground classification then sampled an actor-sized
local grade footprint, including points outside the rectangle. The native
raw sampler rightly refused this. The single research-only patch checks
the same actor-sized margin *before* remote classification, skipping only
near-boundary remote points whose grade probes could go outside; no
clamping, invention of boundary data, removal of physical collisions,
change of bounds, native actions or world layout, or guard relaxation.
Geometry profile and approved bounds unchanged.

Direct paired geometry guards reproduced the original exception at 19
physically occupiable edge locations, all successfully observed by the
patched host. Another 20 valid locations had preserved core ground
observation and no new remote cues; all eight actual frozen start
positions matched full observation exactly. Physical classification and
occupancy checks agree and outside centers are still rejected by both.
The research host uses this same correction in later native research.

## Separate secondary test, original seed/site3
Both unchanged active and intention-withheld policies now completed the
entire 960 simulated seconds. 29 checks verify exact matched physical
trajectories (except fresh world UUID). Per mode 73 ordinary optional
menus, seven canonical live body feedbacks (all retained beyond final raw
projection), 16 admitted body queries, zero supported conditional paths,
zero body-relevant proposals or formed intentions. Native water care
dominated again (Aster 170 and Mira 178 decisions); no override of care.
Thus the repaired-host outcome is **no qualifying intention opportunity**
and not a positive intention result. Preserve original host error and
separate corrected-host result; three original completed sites and one
corrected-host secondary site all lacked qualifying intention choices.
Main and production defaults remain unchanged; this is a tested narrow
research host correction for later review.
