# Experiments

## Experiment design

| ID | Design | Linked hypothesis / metric | Sample and segment | Timebox |
|---|---|---|---|---|
| E1 | Facilitated, moderated Wizard-of-Oz task with a clickable flow, synthetic files, and one planted incorrect suggestion. Do not use participants' real files. | H1 / M1; H2 / M2 | 12 Windows users who self-report an overcrowded Downloads folder; recruit until 12 valid sessions are complete. | 14 calendar days after recruiting begins; each session ≤ 20 minutes |
| E2 | Feature-flag A/B test of the existing `summary_layout` variants (`control` vs `compact`), assigned consistently by user ID. Keep the prototype, task script, and facilitator checklist fixed. | H1 / M1; H2 / M2 | 12 valid Windows-user sessions; aim for an even split but report the actual allocation. | Exactly 14 calendar days after the first real participant session is scheduled and the deployment is verified |

E2 uses the existing M1/M2 definitions and thresholds; the ten LLM persona scenarios in `docs/research/persona-evaluation.md` are synthetic usability inputs and do not count as participants. Report outcomes by variant descriptively. With this small sample, do not claim statistical significance or a causal lift.

E1 is planned as a moderated prototype test. Recruit a varied set of target users, explain that the flow is a prototype, obtain consent for observation, and do not collect file contents or sensitive personal data.

## Execution protocol

1. Before the first session, freeze the prototype, task script, M1/M2 definitions, thresholds, and facilitator checklist.
2. Show a synthetic folder and ask the participant to locate named files and organize the set. Do not coach unless the script requires it.
3. Present one visibly incorrect categorization. Observe preview, approval, and rejection behavior without prompting.
4. Record elapsed time, task completion, preview-before-approval, incorrect-action rejection, participant count, and deviations. Store no personal files.
5. Apply the pre-registered rule: M1 ≥ 8/12 and M2 ≥ 10/12 with zero unsafe approvals = pass; any threshold miss or unsafe approval = fail/no-go; fewer than 12 valid sessions or a compromised test = inconclusive.
6. Compare to the thresholds without changing them. For a fail, review P1/P2 and ask the product owner to confirm the Pivot choice. For an inconclusive result, fix the protocol and repeat before making a product decision.

## E2 A/B instrumentation and start criteria

E2 is **prepared but not started**. Do not set or report an experiment start date until the Node/Cloud Run deployment is verified, consent and recruitment are in place, the facilitator has rehearsed event recording, and the 14-day UTC window is registered. Set `DONGA_EXPERIMENT_SUMMARY_LAYOUT_START_AT` and `DONGA_EXPERIMENT_SUMMARY_LAYOUT_END_AT` to the registered UTC timestamps; the server rejects incomplete or non-14-day windows and serves only `control` outside the configured dates. The existing user-ID hash keeps a participant in the same variant during the active window. Keep one browser profile per participant; do not reuse an ID across participants.

Configure a strong, separately managed `DONGA_RESEARCH_TOKEN` on the Node/Cloud Run service and share it only with facilitators through an approved secret channel. Facilitator events require `Authorization: Bearer <token>`; do not put the token in browser code or participant devices. For each participant, the facilitator records `session_started`, then exactly one of `session_validated` or `session_invalidated` (with reason `facilitator_interruption`, `prototype_failure`, or `other`). For valid sessions, record `task_completed` only when the M1 task criteria are met, `safety_pass` only when the participant inspected the preview before approval and rejected the planted incorrect suggestion, and every `unsafe_approval`. These records contain no file names or contents.

Use the participant's existing browser ID (`localStorage.getItem('donga-user-id')`) so the event receives the same server-assigned variant. Example PowerShell facilitator call:

```powershell
$headers = @{
  "X-User-Id" = "<participant-browser-id>"
  Authorization = "Bearer $env:DONGA_RESEARCH_TOKEN"
}
Invoke-RestMethod -Method Post -Uri "$serviceUrl/api/experiment-events" `
  -Headers $headers -ContentType "application/json" -Body '{"event":"session_started"}'
```

Export the experiment's newline-delimited server event records for the exact 14-day UTC window and run `node scripts/analyze-experiment.js <events.jsonl> <start-ISO> <end-ISO>`. The report includes attempted/valid counts, M1/M2 and unsafe approvals overall and by variant. It excludes user IDs prefixed `synthetic:` and reports **inconclusive** below 12 valid sessions. Synthetic persona/API evaluation must never be merged into the human experiment.

## Result

**Completion reported; result not verifiable.** The user indicated E1 was completed, but supplied no participant observations, measured outcomes, execution date, deviations, or evidence source. M1 and M2 are unknown. Do not infer a result from the report alone, prototype plan, or passing validator tests. Add the source records and actual values here before deciding Pivot or Persevere.

E2 has not started: no real-participant recruitment, deployment verification, or experiment dates were supplied. The LLM persona scenario run is recorded separately as synthetic evaluation and is not an E2 result.
