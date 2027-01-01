# Live bounded sensor scheduling, separate from decision-making

After the independent habitat-1 full-rate observation replay,
run the unchanged ordinary 480s habitat-1 simulation once
more, with the frozen adaptive cadence deciding whether to
perform each additional own local perception call. The
scheduler sees only due observations and prior sampled
positions. No observation of skipped frames is made by
this additional local port. Existing native/social sensing
and choice mechanisms remain identical; only the additional
calibration stream is sampled adaptively. Validate that its
actual observed samples and cadence events match the exact
retrospective selection from the full-rate replay, and
that all original behavior fields reproduce. Report actual
additional perception-call count, not implied overall
simulation runtime savings. This proves runtime integration,
not new rank authority, subjective attention or generalized
motion prediction.
