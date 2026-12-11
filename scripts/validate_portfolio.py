import csv
import json
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
BLUEPRINT = ROOT / "make-workflow" / "Feedback Triage Agent.sanitized.blueprint.json"
SAMPLE_CSV = ROOT / "sample-data" / "sample-reviews.csv"


def main():
    required_files = [
        ROOT / "README.md",
        ROOT / ".github" / "workflows" / "pages.yml",
        ROOT / "make-workflow" / "README.md",
        BLUEPRINT,
        SAMPLE_CSV,
        ROOT / "prototype" / "index.html",
        ROOT / "prototype" / "styles.css",
        ROOT / "prototype" / "app.js",
    ]
    missing_files = [str(path.relative_to(ROOT)) for path in required_files if not path.is_file()]
    if missing_files:
        print(f"Missing required portfolio files: {', '.join(missing_files)}", file=sys.stderr)
        return 1

    with BLUEPRINT.open(encoding="utf-8-sig") as blueprint_file:
        blueprint = json.load(blueprint_file)
    if not isinstance(blueprint, dict):
        print("Sanitized Make.com blueprint must contain a JSON object.", file=sys.stderr)
        return 1
    expected_modules = [
        "google-sheets:filterRows",
        "http:MakeRequest",
        "json:ParseJSON",
        "google-sheets:updateRow",
    ]
    modules = [step.get("module") for step in blueprint.get("flow", [])]
    if modules != expected_modules:
        print("Sanitized Make.com blueprint module sequence does not match the demo.", file=sys.stderr)
        return 1

    with SAMPLE_CSV.open(newline="", encoding="utf-8") as csv_file:
        reader = csv.DictReader(csv_file)
        if reader.fieldnames != ["review_id", "review_text"]:
            print("Sample CSV must have review_id and review_text columns.", file=sys.stderr)
            return 1
        rows = list(reader)

    review_ids = [row["review_id"] for row in rows]
    if len(rows) != 20:
        print(f"Expected 20 synthetic sample reviews; found {len(rows)}.", file=sys.stderr)
        return 1
    if len(set(review_ids)) != len(review_ids):
        print("Sample CSV review_id values must be unique.", file=sys.stderr)
        return 1
    if any(not row["review_id"].startswith("SYN-") or not row["review_text"].strip() for row in rows):
        print("Sample rows must use synthetic IDs and non-empty review text.", file=sys.stderr)
        return 1

    print("Validated required files, sanitized blueprint JSON, and 20 synthetic sample reviews.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
