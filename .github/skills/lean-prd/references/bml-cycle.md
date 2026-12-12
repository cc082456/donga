# Build-Measure-Learn: why the PRD is written in reverse

Lean Startup treats validated learning—not shipping a feature list—as the unit of progress. A cycle starts with a falsifiable belief, chooses the evidence that could disprove it, and builds only enough to collect that evidence:

1. **Learn (desired outcome):** state what must be learned and which decision the result will change.
2. **Measure (evidence):** choose an observable metric, a target segment/sample, a method, a timebox, and a pre-registered decision threshold.
3. **Build (smallest test):** implement or manually deliver only what is needed to run that measurement.

The planning sequence is therefore **Learn → Measure → Build**, the reverse of the execution loop **Build → Measure → Learn**. Starting with a feature list biases the team toward building before it knows which assumption is riskiest or what evidence would count.

Write hypotheses first, derive metrics and experiments from them, and constrain the MVP and milestones to those experiments. Write `00-overview.md` last because it summarizes the choices and evidence in the other sections; it is not a substitute for making them.

## Evidence discipline

- Label each statement as an assumption, target, observation, or decision.
- A metric needs a definition, unit, source, denominator where applicable, time window, and threshold.
- An experiment needs a hypothesis, metric, segment, sample, procedure, duration, and decision rule.
- Keep planned evidence separate from observed evidence. A plan, prototype, or successful test suite is not proof of customer demand.
- Log null, negative, and inconclusive results. Do not change a threshold after seeing results without recording a new cycle.

## Decision vocabulary

- **Persevere:** the agreed primary threshold is met for the intended segment and the evidence is credible enough to continue to the next validation milestone.
- **Pivot:** the primary threshold is missed, a critical risk is confirmed, or the evidence invalidates the current value proposition; select a documented Pivot option and define a new test.
- **Inconclusive:** the sample, instrumentation, or execution was insufficient. Do not call it Persevere; repair the test and repeat or narrow it.
