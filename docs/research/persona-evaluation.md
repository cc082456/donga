# LLM persona scenario evaluation

## Scope and evidence label

**Synthetic evaluation only — not feedback from real people.** An LLM generated ten distinct user profiles, usage patterns, scenarios, and qualitative reactions to the `control` and `compact` summary layouts. The profiles are stored in [`persona-scenarios.json`](./persona-scenarios.json). No real user was recruited or interviewed, and no participant metrics were inferred from these simulations.

The automated evaluation drove each synthetic ID through the Node app's `/api/config` and `/api/experiment-events` endpoints. It checked stable assignment across repeated config requests, both variants being represented, event acceptance, and exclusion of every `synthetic:` record from human M1/M2 calculations. This validates assignment and telemetry plumbing; it does not simulate browser rendering, accessibility technology, or human task completion.

## Scenario feedback

| Synthetic persona | Scenario / distinct pattern | LLM-generated feedback theme |
|---|---|---|
| Busy parent | Quickly scans a mixed set of family photos and school PDFs | Category counts reduce decision effort; keep the compact layout legible |
| Deadline-driven student | Finds document and PDF counts among coursework downloads | Summary helps; preserve per-file category badges |
| Visual designer | Cross-checks image formats against a PDF contract | Both the image count and individual badges matter |
| Junior developer | Reviews source files, a README, and screenshots in a bug bundle | Compact spacing helps dense lists; keep category badges |
| Low-vision user | Reads the summary at browser zoom and locates clear preview | Smaller text is a readability risk; do not trade legibility for density |
| Keyboard/screen-reader user | Selects files and navigates to clear preview without a mouse | Focus order, accessible names, and result announcements outweigh spacing |
| Privacy-cautious worker | Checks privacy before selecting client and personal files | Keep the local-processing and no-upload explanation visible |
| Small-screen commuter | Scans long file names on a narrow viewport | Reduced spacing helps, but smaller text hurts readability |
| First-time user | Checks whether preview changes original files | Keep the no-change explanation and category meaning explicit |
| Multilingual coordinator | Reviews mixed-language names and unknown file extensions | Explain unsupported formats and ensure unknown files remain visible |

## Evaluation outcome

- Ten unique synthetic personas completed the API-level scenario run; the tests confirmed stable assignment and at least one assignment to each variant.
- The clearest design risk was readability: the compact variant had reduced summary font size. The compact style now changes spacing only and preserves the base font size.
- Category badges, privacy messaging, keyboard behavior, and unknown-file clarity were repeated qualitative concerns; these are design inputs, not measured preference rates.
- The run provides no evidence for M1, M2, or a real-user preference between variants. Those require the 12-participant E2 protocol in [`05-experiments.md`](../prd/05-experiments.md).
