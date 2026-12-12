# Validation plan

## Validation milestones

| ID | Validation unit and linked evidence | Timebox | Numeric exit condition | No-Go Pivot |
|---|---|---|---|---|
| MS0 | Confirm target segment access and protocol readiness; H2 / M2 / E1 | 1 week | 12 eligible participants recruited or scheduled; prototype, consent script, and safety checklist pass review | P1 if safe preview/reject cannot be explained; P2 if segment recruitment fails |
| MS1 | Test value and trust with synthetic fixtures; H1, H2 / M1, M2 / E1 | 14 days | 12 valid sessions; M1 ≥ 8/12, M2 ≥ 10/12, and zero unsafe approvals | P1 for trust failure; P2 for value or segment failure |
| MS2 | Verify technical feasibility of a local, reversible slice; H2 / M2 / E1 follow-up test | 2 weeks after MS1 passes | 20 scripted synthetic-file operations, 20/20 previewed before execution, 20/20 restored by undo, zero data loss | P1 if users distrust controls; P2 if safe recovery is not feasible in scope |
| MS3 | Confirm repeat use intent/behavior and support burden before release; H1 / M1 / E1 follow-up | 4 weeks after MS2 passes | At least 6/12 pilot users complete a second cleanup within 14 days; zero unrecoverable incidents | P2 if repeat value is below threshold; P1 if safety confidence regresses |

MS2 and MS3 are future validation plans, not completed work. Their linked metrics and experiments must be specified before those tests begin; do not treat engineering completion as a milestone pass.
