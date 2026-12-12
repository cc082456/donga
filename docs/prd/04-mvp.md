# MVP

## MVP type and learning goal

**Type:** Wizard of Oz with a clickable, non-executing prototype and disposable synthetic file fixtures. A facilitator can present pre-scripted categorization suggestions. The MVP tests whether users understand and trust the workflow; it does not automate or touch their personal files.

**Learning goal:** Observe whether the proposed workflow solves a recognizable cleanup task (H1) while preserving user control (H2), measured by M1 and M2 in E1.

## In-scope and out-of-scope

| Scope | Item | Linked hypothesis | Acceptance / boundary |
|---|---|---|---|
| In | Preview screen showing proposed file moves and the reason for each suggestion | H2 | Participant can inspect before any simulated approval |
| In | Scripted organization task over a disposable synthetic Downloads set | H1 | Facilitator records task completion and elapsed time for M1 |
| In | One planted incorrect suggestion and a visible reject action | H2 | Facilitator observes whether the participant rejects it for M2 |
| In | Recovery/undo concept shown as a prototype state | H2 | No actual move or delete operation is performed |
| Out | Reading, moving, deleting, or uploading participants' personal files | — | Prohibited in this discovery MVP |
| Out | Background automation, cloud sync, account creation, and production packaging | — | No demand or safety evidence yet |
| Out | Machine-learning classification or broad file-format support | — | Not required to test H1/H2 |

## Numeric success criteria

Proceed to a more realistic prototype only if the E1 sample is valid and both thresholds are met: M1 ≥ 8/12 and M2 ≥ 10/12 with zero unsafe approvals. Any unsafe approval triggers a safety review and blocks real-file actions regardless of M1. Fewer than 12 valid sessions, material protocol deviations, or unavailable instrumentation means **inconclusive**, not success.
