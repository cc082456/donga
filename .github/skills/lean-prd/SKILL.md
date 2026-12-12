---
name: lean-prd
description: Turn a one-line product idea into a hypothesis-first, 12-file Lean Startup PRD, then record a measured Build-Measure-Learn cycle with /lean-prd cycle.
---

# lean-prd

Use this skill when a user asks to create or update a Lean Startup PRD, validate its structure, or record a BML cycle. The project idea is the only required starting input; use `docs/prd/` as the output directory.

## Why hypotheses come first and the overview comes last

Start with hypotheses because a feature idea is only a guess until the team identifies what could prove it wrong. Metrics and experiments then define the evidence needed to test that guess, so the MVP can be limited to what the test actually needs. Write the overview last because it should summarize those decisions and the evidence honestly, rather than anchoring the team to an untested feature plan.

## Create a PRD

1. Read the idea and relevant project context. If no idea is provided, ask for one. Do not silently invent customers, research findings, budgets, or team commitments.
2. Read [the PRD specification](references/prd-spec.md) and [the BML rationale](references/bml-cycle.md). Create exactly the 12 files and required sections in the specification.
3. Work in the order `02-hypotheses` → `03-metrics` → `04-mvp` → `05-experiments` → `06-team` → `07-tech-stack` → `08-milestones` → `09-pivot-guardrails` → `10-cycle-log` → `11-retrospective` → `01-problem` → `00-overview`. Form testable beliefs before writing the overview: it is a synthesis, not the starting point.
4. Make assumptions explicit and label unmeasured values as targets or unknowns. Every MVP In-scope item must name a hypothesis. Each hypothesis must connect to a metric, experiment, milestone, and a relevant Pivot option.
5. Run `python .github/skills/lean-prd/scripts/validate_prd.py docs/prd`. Fix structural and reference errors before reporting completion.
6. Report the created files, validation result, and any unresolved evidence gaps.

## Record a BML cycle (`/lean-prd cycle`)

1. Read the current PRD and confirm the experiment, sample, method, baseline, threshold, and timebox with the user. If a necessary value is missing, ask before making a decision.
2. Record the plan and the pre-registered decision rule in `05-experiments.md` and `10-cycle-log.md`.
3. Build/run only the agreed MVP or experiment. Record observed evidence, sample size, dates, and deviations. Never present hypothetical, synthetic, or unrun results as a real test.
4. Compare the observed metric with the pre-registered threshold. Recommend Pivot or Persevere; state the evidence and uncertainty. Ask the user to confirm the decision if the evidence is ambiguous or if the choice would commit resources.
5. Update the chosen decision and resulting changes in `09-pivot-guardrails.md`, record what changed in `00-overview.md`, and complete `11-retrospective.md`. Preserve the old hypothesis and result in the cycle log rather than erasing history.
6. Re-run the validator and report the decision, evidence, and follow-up milestone.

## Safety and quality checks

- Do not claim validation based on desk research, code passing, or an imagined interview.
- Keep the requested 12-file format; do not combine sections into one document.
- Use numeric, time-bounded thresholds for success and explicit No-Go/Pivot options.
- Refer to [the specification](references/prd-spec.md) for role/FTE, stack-cost, MVP, milestone, and cross-reference requirements.
