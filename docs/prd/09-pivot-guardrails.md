# Pivot and decision guardrails

## Decision guardrails

- Run the experiment against the thresholds registered in `03-metrics.md`; do not move thresholds after observing results.
- **Persevere** only when the relevant milestone passes with the required valid sample and no safety stop.
- **Pivot** when a threshold is missed or a critical assumption is disproven. **Inconclusive** when sample quality or protocol is inadequate; repair and repeat rather than claiming success.
- Any unsafe approval or actual personal-file exposure is an immediate stop, even if a numeric target is otherwise met.
- The product lead recommends a decision; the product owner confirms Pivot/Persevere and any material spend.

## Pivot options

| ID | Trigger / linked milestone | Changed assumption and next test | Resource consequence |
|---|---|---|---|
| P1 | H2 / M2 trust threshold missed or any unsafe approval at MS0/MS1/MS2 | Assume automatic suggestions are too risky; test a user-led review/search experience with no automated action, then rerun a synthetic-file safety test before any real-file work. | Freeze file-action engineering; spend up to one week on interaction redesign and moderated retest. |
| P2 | H1 / M1 value threshold missed at MS0/MS1, recruitment fails, or repeat-use threshold missed at MS3 | Assume Downloads cleanup is not a frequent enough job or the segment is wrong; interview/recruit a narrower segment and test a different file-finding or duplicate-review job. | Stop broad organizer scope; allow one timeboxed discovery cycle before further engineering. |

## Decision history

| Date | Milestone | Evidence | Decision | Confirmation |
|---|---|---|---|---|
| 2026-12-12 | MS0 / E1 | E1 completion reported; participant counts, M1/M2 values, date, and evidence source not supplied | Inconclusive; hold further build and Pivot/Persevere decision until evidence is verified | Product owner to provide/review source results |
