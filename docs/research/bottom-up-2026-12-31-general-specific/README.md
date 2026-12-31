# Learning from general experience in unfamiliar situations
The original genome predictor's context evidence was useful but sparse.
This opt-in extension learns a general expectation from earlier motor
experiences, then adapts that expectation from observations of similar objects.
It does not inherit a mapping between actions and outcomes. The native port
provides only observable, certified paid effects, not species, recipes or reward.
The agent begins with uniform expectations. There is no chooser intervention.

## Fresh native evaluation
Frozen selection found 6,288 candidate starts after excluding 36 earlier
published positions. All six selected natural sites had the same grassy
initial visual category; no thresholds were loosened to add others. New seeds
75200–75205. Each ran ordinary native behavior for 180 simulated seconds.
There were 402 completed contacts, of which 124 inspections excluded; 278
motor forecasts, 224 scored certified effects (44 material detachments, 32
custody acquisitions, 148 observed non-detachments); 54 unknown unscored.

| prediction | log loss (lower better) | Brier sum (lower better) | top-label accuracy |
|---|---:|---:|---:|
| uniform | 1.09861 | 0.66667 | 19.64% |
| cue-only | 1.04453 | 0.63337 | 35.27% |
| motor-only | 0.85245 | 0.50840 | 55.36% |
| cue+motor | 0.87875 | 0.50795 | 55.80% |
| simple fallback | 0.82253 | 0.47285 | 68.75% |
| hierarchical | 0.79467 | 0.46495 | 63.39% |

Hierarchical log loss improved over motor-only by approximately 6.78% across
all 224 scored forecasts and beat it at every site, both agents. It also beat
simple fallback on log loss and Brier at all six sites; fallback had higher
top-label accuracy. On the 100 scored contacts with prior matching context
evidence, hierarchical loss 0.54372 vs cue+motor 0.60612 and motor-only 0.67315.
The full six-site result supports combining general and specific experience
to predict observable effects; not yet better actions, curiosity, emotional
experience, or survival. Outcomes are categories, not scalar rewards.
All sites begin with grass-like cues; other worlds/new categories remain unproven.
Unknown results and uncompleted/censored contacts are not negative evidence.

## Verification
Fresh panel and general-specific algorithm frozen before simulation. Six actual
ordinary native runs, 1,668 independent probability reconstruction checks and
26 new safeguards passed. Exact repeated audit against retained streams.
Forecasts are computed from admission before actual outcome, respecting
earlier own distinct-target, scope, time and sequence evidence. No future
information or duplicate cross-pool target contributes. Exact original
predictor remains unchanged. Algorithm exported via opt-in DNA experimental
entry only. Native game/defaults/save/main unchanged. See expected-compact.json
for per-site, actor and calibration details. Run bash run.sh from a clone with
pinned baseline available. Full packaging/regeneration script not independently
rerun after publication; six new native simulations and audit were executed.
