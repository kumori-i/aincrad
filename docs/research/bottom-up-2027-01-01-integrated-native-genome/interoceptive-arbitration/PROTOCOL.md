# Learn which predictive context to trust

The first development trajectory suggests general state history can help,
but more detailed action/temporal context can overfit. Instead of selecting
an expert manually after the holdout, test an independent, generic
prequential mixture. Predictors' own earlier forecast errors determine
their relative influence, separately per actor, epoch and body dimension.
No task reward, labels of beneficial/harmful actions, outcome lookahead,
or cross-agent data. Freeze before second trajectory completes.

Start five experts equally weighted; use normalized exp(-cumulative
Brier loss) from earlier resolved predictions, learning rate 1.
Observe only exact qualified own action episodes or native 30s horizon
endpoints. At a query, resolved endpoints must be strictly earlier; do not
update weights from its outcome or a simultaneous completion. Score all
fixed experts and the mixture over the same target/denominator; report
losses and actual changes. To avoid a false causal decision claim, no
directional forecast or rank activation from this mixture. If useful,
later test context-specific calibration and compare with native behavior.
