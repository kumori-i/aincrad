# Online recognition of partial peer motor motion

Full movement recognition cannot anticipate a peer's action
before it completes. The local hand radius can be available
mid-movement, but the first sample may be unknown when a
movement just starts with no paid progress. This is an
observational boundary, not a cue to assume intention.

Test a separate prefix learner, using only the same earlier
own exact paid complete scalar trajectories. Use the same
12-point radius normalization, max distance, margin, and
prior individual variation calibration as the full recognizer.
At each visible scalar prefix with at least four contiguous
samples since a visible still boundary, compare to prefixes
of prior own complete trajectories at the same observed sample
length. Do not normalize using the ongoing peer's unknown
final duration. If one intermediate unknown sensor frame
occurred between still and first radius, the onset may be
offset by one sample. Evaluate both offset 0 and 1, requiring
the same calibrated non-null class under both alignments.
Greater gaps are an abstention; no private elapsed motor
phase or target provided. Use a complete earlier own history
and directed-only earlier own history independently; masked
and blank controls must abstain.

First observed tentative label, not earliest correct label,
is scored against an independently attested later peer paid
completion. Count all matched movements, wrong, abstained,
unqualified boundaries/censored. A tentative motor pattern
is not a known target or social intention. Separately report
the prefix actually visible just before the already documented
site0 optional choice at tick6259; no threshold retuning based
on its outcome. This is exploratory at site0 and the same
unchanged second frozen geometry is the holdout. No choice
or body physiology changes.
