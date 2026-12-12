#!/usr/bin/env python3
"""Validate the lean-prd 12-file structure and cross-document identifiers."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

FILES = {
    "00-overview.md": ("Product snapshot", "Current decision", "Evidence status"),
    "01-problem.md": (
        "Target customer",
        "Problem and context",
        "Existing alternatives",
        "Evidence and unknowns",
    ),
    "02-hypotheses.md": ("Riskiest assumptions", "Hypothesis register"),
    "03-metrics.md": ("North-star and guardrail metrics", "Metric register"),
    "04-mvp.md": (
        "MVP type and learning goal",
        "In-scope and out-of-scope",
        "Numeric success criteria",
    ),
    "05-experiments.md": ("Experiment design", "Execution protocol", "Result"),
    "06-team.md": ("Team and ownership", "Hiring and decision rules"),
    "07-tech-stack.md": ("Stack decision register", "Cost and exit plan"),
    "08-milestones.md": ("Validation milestones",),
    "09-pivot-guardrails.md": (
        "Decision guardrails",
        "Pivot options",
        "Decision history",
    ),
    "10-cycle-log.md": ("Cycle records",),
    "11-retrospective.md": ("Cycle retrospective", "Follow-up actions"),
}
ID_PATTERNS = {
    prefix: re.compile(rf"(?<![A-Za-z0-9]){prefix}\d+(?![A-Za-z0-9])")
    for prefix in ("H", "M", "E", "MS", "P")
}


def table_rows(text: str) -> list[list[str]]:
    rows = []
    for line in text.splitlines():
        if not line.strip().startswith("|"):
            continue
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if cells and not all(re.fullmatch(r":?-{3,}:?", cell) for cell in cells):
            rows.append(cells)
    return rows


def validate(prd_dir: Path) -> list[str]:
    errors: list[str] = []
    expected = set(FILES)
    actual = {path.name for path in prd_dir.glob("*.md")}
    for name in sorted(expected - actual):
        errors.append(f"missing required file: {name}")
    for name in sorted(actual - expected):
        errors.append(f"unexpected Markdown file: {name}")

    documents: dict[str, str] = {}
    for name, headings in FILES.items():
        path = prd_dir / name
        if not path.is_file():
            continue
        text = path.read_text(encoding="utf-8")
        documents[name] = text
        for heading in headings:
            if f"## {heading}" not in text.splitlines():
                errors.append(f"{name}: missing heading '## {heading}'")

    if not documents:
        return errors

    by_document = {
        name: {
            prefix: set(pattern.findall(text))
            for prefix, pattern in ID_PATTERNS.items()
        }
        for name, text in documents.items()
    }

    def declared(prefix: str, filename: str) -> set[str]:
        return by_document.get(filename, {}).get(prefix, set())

    for prefix, filename in (
        ("H", "02-hypotheses.md"),
        ("M", "03-metrics.md"),
        ("E", "05-experiments.md"),
        ("MS", "08-milestones.md"),
        ("P", "09-pivot-guardrails.md"),
    ):
        if not declared(prefix, filename):
            errors.append(f"{filename}: no {prefix}# identifiers found")

    all_ids = {
        prefix: set().union(*(ids[prefix] for ids in by_document.values()))
        for prefix in ID_PATTERNS
    }
    required_links = (
        ("03-metrics.md", "M", "H"),
        ("05-experiments.md", "E", "H"),
        ("05-experiments.md", "E", "M"),
        ("08-milestones.md", "MS", "H"),
        ("08-milestones.md", "MS", "M"),
        ("08-milestones.md", "MS", "E"),
        ("08-milestones.md", "MS", "P"),
        ("09-pivot-guardrails.md", "P", "MS"),
        ("09-pivot-guardrails.md", "P", "H"),
    )
    for filename, local_prefix, linked_prefix in required_links:
        ids = by_document.get(filename, {})
        if not ids.get(local_prefix):
            continue
        linked = ids.get(linked_prefix, set())
        if not linked:
            errors.append(f"{filename}: {local_prefix}# entries must reference {linked_prefix}#")
        for identifier in sorted(linked - all_ids[linked_prefix]):
            errors.append(f"{filename}: references undefined {identifier}")

    link_destinations = {
        "H": ("03-metrics.md", "05-experiments.md", "08-milestones.md",
              "09-pivot-guardrails.md"),
        "M": ("05-experiments.md", "08-milestones.md"),
        "E": ("08-milestones.md",),
        "MS": ("09-pivot-guardrails.md",),
        "P": ("08-milestones.md",),
    }
    for prefix, source in (
        ("H", "02-hypotheses.md"),
        ("M", "03-metrics.md"),
        ("E", "05-experiments.md"),
        ("MS", "08-milestones.md"),
        ("P", "09-pivot-guardrails.md"),
    ):
        for identifier in sorted(declared(prefix, source)):
            for destination in link_destinations[prefix]:
                if identifier not in by_document.get(destination, {}).get(prefix, set()):
                    errors.append(
                        f"{source}: {identifier} is not cross-referenced in {destination}"
                    )

    for name in ("02-hypotheses.md", "03-metrics.md", "05-experiments.md",
                 "08-milestones.md", "09-pivot-guardrails.md", "04-mvp.md"):
        ids = by_document.get(name, {})
        for prefix, references in ids.items():
            for identifier in sorted(references - all_ids[prefix]):
                errors.append(f"{name}: references undefined {identifier}")

    mvp_rows = table_rows(documents.get("04-mvp.md", ""))
    in_rows = [row for row in mvp_rows if row and row[0].lower() == "in"]
    if not in_rows:
        errors.append("04-mvp.md: no In-scope table rows found")
    for row in in_rows:
        if not any(ID_PATTERNS["H"].search(cell) for cell in row):
            errors.append("04-mvp.md: each In-scope row must link an H# hypothesis")
    mvp_text = documents.get("04-mvp.md", "")
    type_section = re.search(
        r"## MVP type and learning goal(.*?)(?=^## |\Z)",
        mvp_text,
        re.MULTILINE | re.DOTALL,
    )
    if not type_section or not re.search(
        r"Wizard of Oz|concierge|prototype|functional slice",
        type_section.group(1),
        re.IGNORECASE,
    ):
        errors.append("04-mvp.md: specify an MVP type")
    success_section = re.search(
        r"## Numeric success criteria(.*?)(?=^## |\Z)",
        mvp_text,
        re.MULTILINE | re.DOTALL,
    )
    if not success_section or not re.search(r"\d", success_section.group(1)):
        errors.append("04-mvp.md: numeric success criteria are required")

    team_rows = table_rows(documents.get("06-team.md", ""))
    role_rows = [row for row in team_rows if len(row) >= 5 and re.search(r"\d", row[1])]
    if not role_rows:
        errors.append("06-team.md: role rows must include FTE, ownership, milestone, and hiring priority")
    for row in role_rows:
        if not ID_PATTERNS["MS"].search(row[3]):
            errors.append("06-team.md: each role must name an owned milestone")

    stack_rows = table_rows(documents.get("07-tech-stack.md", ""))
    stack_rows = [row for row in stack_rows if len(row) >= 6 and row[0].lower() != "layer"]
    if not stack_rows:
        errors.append("07-tech-stack.md: stack rows must include all six decision columns")
    for row in stack_rows:
        if any(not cell for cell in row[:6]):
            errors.append(
                "07-tech-stack.md: each stack row needs layer, choice, rationale, "
                "alternative, monthly cost, and switching condition"
            )

    milestone_rows = table_rows(documents.get("08-milestones.md", ""))
    milestones = {
        row[0]: row for row in milestone_rows
        if row and re.fullmatch(r"MS\d+", row[0])
    }
    for number in range(4):
        identifier = f"MS{number}"
        row = milestones.get(identifier)
        if row is None:
            errors.append(f"08-milestones.md: missing validation milestone {identifier}")
            continue
        row_text = " ".join(row)
        for prefix in ("H", "M", "E", "P"):
            if not ID_PATTERNS[prefix].search(row_text):
                errors.append(f"08-milestones.md: {identifier} must link {prefix}#")
        if not re.search(r"\d", " ".join(row[2:])):
            errors.append(f"08-milestones.md: {identifier} needs a numeric exit condition and timebox")

    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("prd_dir", nargs="?", type=Path, default=Path("docs/prd"))
    args = parser.parse_args()
    if not args.prd_dir.is_dir():
        print(f"PRD directory not found: {args.prd_dir}", file=sys.stderr)
        return 2
    errors = validate(args.prd_dir)
    if errors:
        print("\n".join(f"ERROR: {error}" for error in errors))
        return 1
    print(f"PRD structure valid: {args.prd_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
