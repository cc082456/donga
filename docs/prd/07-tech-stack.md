# Technology stack

## Stack decision register

All choices below are proposed for a disposable discovery prototype. Costs are estimates for the stated pilot scope, not vendor quotes. Production architecture is deliberately undecided.

| Layer | Choice | Rationale | Alternative | Monthly cost (pilot estimate) | Switching condition |
|---|---|---|---|---:|---|
| Prototype UI | Local clickable HTML/CSS prototype | Tests interaction without real file permissions or accounts | Paper storyboard | $0 | Move to a local functional slice only after MS1 passes and safety review approves |
| Synthetic fixtures | Version-controlled generated filenames and metadata only | Repeatable tasks without personal data | Hand-authored fixture | $0 | Replace only if validated file diversity requires it |
| Session notes | Minimal facilitator checklist stored locally with participant codes | Captures M1/M2 without collecting file contents | Anonymous paper checklist | $0 | Adopt managed storage only if consent, access controls, and retention are approved |
| Existing project language | Python for future local CLI feasibility spike | Repository currently presents a Python CI workflow; no product implementation is assumed | Rust or a shell prototype | $0 for local pilot; runtime costs TBD | Revisit after MS2 based on access-control, recovery, and packaging requirements |
| Distribution | No distribution; run prototype locally with facilitator | Avoids installation and real-file permissions during discovery | Private static prototype | $0 | Choose packaging only after MS3 and privacy review |

## Cost and exit plan

Expected incremental pilot spend is $0 in software/services, excluding staff time and participant compensation (budget not yet approved). Do not add a cloud service or collect file contents for E1. Any increase in monthly run cost, personal-data processing, or real-file access requires a new architecture and privacy review at MS2. The Python language choice is provisional, not a commitment to ship a CLI.
