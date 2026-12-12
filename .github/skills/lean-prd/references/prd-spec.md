# lean-prd 12-file specification

Create these files under `docs/prd/`; each has a required H2 heading. Keep IDs stable across revisions.

| File | Required sections |
|---|---|
| `00-overview.md` | `## Product snapshot`, `## Current decision`, `## Evidence status` |
| `01-problem.md` | `## Target customer`, `## Problem and context`, `## Existing alternatives`, `## Evidence and unknowns` |
| `02-hypotheses.md` | `## Riskiest assumptions`, `## Hypothesis register` |
| `03-metrics.md` | `## North-star and guardrail metrics`, `## Metric register` |
| `04-mvp.md` | `## MVP type and learning goal`, `## In-scope and out-of-scope`, `## Numeric success criteria` |
| `05-experiments.md` | `## Experiment design`, `## Execution protocol`, `## Result` |
| `06-team.md` | `## Team and ownership`, `## Hiring and decision rules` |
| `07-tech-stack.md` | `## Stack decision register`, `## Cost and exit plan` |
| `08-milestones.md` | `## Validation milestones` |
| `09-pivot-guardrails.md` | `## Decision guardrails`, `## Pivot options`, `## Decision history` |
| `10-cycle-log.md` | `## Cycle records` |
| `11-retrospective.md` | `## Cycle retrospective`, `## Follow-up actions` |

## Required content

- Hypotheses use `H1`, `H2`, … and specify customer, behavior/outcome, measurable threshold, and timeframe.
- Metrics use `M1`, `M2`, … and specify formula, unit, source, window, target, and linked hypothesis.
- Experiments use `E1`, `E2`, … and specify linked H#/M#, segment, sample size, method, timebox, and pass/fail/inconclusive rules.
- MVP In-scope rows identify a linked H#. State the MVP method (for example concierge, Wizard of Oz, prototype, or functional slice); do not imply unbuilt capabilities exist.
- Team roles specify role, FTE, ownership, milestone, hiring priority, and decision authority. “Need developers” alone is insufficient.
- Each stack row documents layer, choice, rationale, alternative, monthly cost, and switching condition.
- Milestones are validation units `MS0`–`MS3`, not feature bundles. Each has an H#/M#/E#, numeric exit condition, timebox, and No-Go P#.
- Pivot options use `P1`, `P2`, … and identify trigger, changed assumption, next test, and resource consequence. Link P# to the milestone decision it handles.
- The overview is written last and must distinguish observed evidence from plans/targets.
- `10-cycle-log.md` and `11-retrospective.md` may state that no real cycle has yet been run; never fabricate outcomes.

## Reference validation

`validate_prd.py` checks the exact file set and required section headings, then checks that declared H#/M#/E#/MS#/P# IDs exist and that the document set contains the expected H→M→E→MS→P linkage. Keep identifiers in visible Markdown text (not only in images or HTML comments).

## Examples of sufficient specificity

| Insufficient | Sufficient |
|---|---|
| “Build a file organizer; success is users like it.” | “In a 14-day concierge test, at least 8 of 12 target users complete one safe cleanup and at least 6 return within 7 days; otherwise test the trust/preview Pivot.” |
| “Hire engineers and use a modern stack.” | “Product engineer, 1.0 FTE, owns MS1, hire after MS0 passes; Python CLI is chosen for the existing prototype, $0/month at pilot scale, switch if a GUI workflow is validated.” |
