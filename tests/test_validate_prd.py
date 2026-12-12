import importlib.util
from pathlib import Path

SPEC = importlib.util.spec_from_file_location(
    "validate_prd",
    Path(__file__).parents[1]
    / ".github"
    / "skills"
    / "lean-prd"
    / "scripts"
    / "validate_prd.py",
)
assert SPEC is not None and SPEC.loader is not None
validator = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(validator)


def test_generated_prd_is_valid():
    root = Path(__file__).parents[1] / "docs" / "prd"
    assert validator.validate(root) == []


def test_validator_rejects_missing_required_document(tmp_path):
    for name, headings in validator.FILES.items():
        (tmp_path / name).write_text(
            "\n".join(f"## {heading}" for heading in headings),
            encoding="utf-8",
        )
    (tmp_path / "00-overview.md").unlink()
    errors = validator.validate(tmp_path)
    assert "missing required file: 00-overview.md" in errors


def test_validator_rejects_missing_cross_reference(tmp_path):
    for name, headings in validator.FILES.items():
        (tmp_path / name).write_text(
            "\n".join(f"## {heading}" for heading in headings),
            encoding="utf-8",
        )
    (tmp_path / "02-hypotheses.md").write_text(
        "## Riskiest assumptions\n## Hypothesis register\nH1", encoding="utf-8"
    )
    (tmp_path / "03-metrics.md").write_text(
        "## North-star and guardrail metrics\n## Metric register\nM1", encoding="utf-8"
    )
    errors = validator.validate(tmp_path)
    assert any("03-metrics.md: M# entries must reference H#" in e for e in errors)
