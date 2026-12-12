# donga
파일 정리 도구

# Features
 - 파일 탐색 및 자동 분류
 - 파일 정리 및 복구
 - 중복 파일 탐지 및 관리

## Lean PRD

`lean-prd` is an Agent Skill at `.github/skills/lean-prd/`. It turns this file-organization idea into a hypothesis-first PRD in 12 separate Markdown files under `docs/prd/`. Use `/lean-prd` to create or revise the PRD and `/lean-prd cycle` to record an evidence-based Build-Measure-Learn cycle. The skill does not invent experiment results; cycle 1 remains pending until user sessions are actually run.

Validate the PRD structure and cross-references with:

```powershell
python .github/skills/lean-prd/scripts/validate_prd.py docs/prd
```
