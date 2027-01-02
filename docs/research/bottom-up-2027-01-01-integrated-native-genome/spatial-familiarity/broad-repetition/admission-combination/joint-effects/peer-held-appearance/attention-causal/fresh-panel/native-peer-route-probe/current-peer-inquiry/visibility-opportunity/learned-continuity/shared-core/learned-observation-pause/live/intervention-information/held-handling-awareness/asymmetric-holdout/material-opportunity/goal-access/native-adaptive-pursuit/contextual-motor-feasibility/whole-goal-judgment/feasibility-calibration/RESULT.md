# Predicting whole-plan feasibility separately from conditional paid cost
The earlier cost calibration deliberately excludes physically uncompleted
routes from completed cost evidence. For this separate outcome question,
actual paid ROUTE_BLOCKED, SLIPPED and ACTION_TIMEOUT are observed
noncompletions, not neutral interventions or full cost. Previously the
risk diagnostic classified only arrivals and fully funded horizon
timeouts, omitting other genuine physical terminations. This new
denominator makes those outcomes explicit.

Eight native 900s lives, 324 exact prior-forecast and paid-terminal
receipts, 196 completed,128 paid-uncompleted, no neutral terminal
among complete forecasts. Use only earlier same individual outcome
matches, conditioned by current observed context, forecast horizon
regime, and weakest learned prior segment completion fraction. A
fraction of net closure is not itself a success probability. Learn
tentative empirical completion likelihood, abstain on sparse evidence,
no shared learned weights or ground truth.
8,788 assertions; 214 paired cases with sufficient history (131
completions,83 noncompletions),110 abstentions. Summed Brier raw
horizon42.000, weakest-fraction proxy36.364, learned30.825, neutral53.5.
26.6% lower Brier vs raw horizon rule on matched subset, 15.2% lower
vs weakest fraction proxy. Four sites improve versus raw, four worsen
or remain slightly worse; fresh74258 improves but74257 worsens.
Raw horizon error was59/324 overall, not zero. No actual choice change,
no claim of a universal accurate probability or improved survival.
Cost and feasibility must remain distinct.

Candidate-route shadow uses full conditional forecast fields (compact
prior archives omit the required completion fractions, so reconstruct
rather than count those as no opportunity). Two genuine frozen raw
shadow lives74258 and74254,21 menus/95 distinct-initial pairs with
paired feasibility support,2,549 checks. Frozen tentative criterion
veto a raw cost gate when alternate likelihood differs adversely by
>=.20; confidence-only proposal if positive difference>=.20,
alternate >=.60 and paid estimate within horizon. No veto on the two
paired existing gates, and no additional proposed choice. Coverage of
the blocked gate at74254 is not established. Do not apply policy.
