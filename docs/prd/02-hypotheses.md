# Hypotheses

## Riskiest assumptions

H2 is riskiest: even if sorting is useful, users may not trust a tool near personal files. Test it first with synthetic files and a visible preview/undo concept. H1 is the value assumption and is also unvalidated.

## Hypothesis register

| ID | Falsifiable hypothesis | Risk | Linked metric |
|---|---|---|---|
| H1 | Among recruited Windows users with an overcrowded Downloads folder, at least 8 of 12 will complete the defined cleanup task within 15 minutes using the proposed flow. | Value / usability | M1 |
| H2 | In a facilitated test using synthetic files, at least 10 of 12 users will review the proposed actions before approval, and none will proceed when shown a clearly incorrect action. | Trust / safety | M2 |

Both statements are **targets**, not findings. E1 is the planned first test; MS0 is the initial gate. If H2 fails its threshold, consider P1 before implementation.
