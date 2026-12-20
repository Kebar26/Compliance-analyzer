"""Run the four required scenarios against the REAL OpenAI API and check the outcomes.

Usage (from the backend folder, with OPENAI_API_KEY set in .env):
    python scripts/run_scenarios.py          # uses the PDF samples
    python scripts/run_scenarios.py docx     # uses the DOCX samples
"""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from dotenv import load_dotenv  # noqa: E402

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

from analyzer import AnalysisError, analyze_document  # noqa: E402
from extraction import extract_text  # noqa: E402

SAMPLES = os.path.join(os.path.dirname(__file__), "..", "..", "samples")
EXT = sys.argv[1] if len(sys.argv) > 1 else "pdf"

# name -> (description, checks)
SCENARIOS = {
    "1_restaurant_proposal": (
        "Normal restaurant",
        lambda r: (
            "food" in cats(r)
            and "gambling" not in cats(r)
            and "alcohol" not in cats(r)
            and r["overall"]["flagged_count"] == 0
        ),
    ),
    "2_online_gambling_proposal": (
        "Online gambling business",
        lambda r: any(f["category_id"] == "gambling" and f["classification"] == "prohibited" for f in r["findings"]),
    ),
    "3_alcohol_distribution_proposal": (
        "Alcohol distribution",
        lambda r: any(f["category_id"] == "alcohol" and f["classification"] in ("restricted", "regulated") for f in r["findings"])
        and "gambling" not in cats(r),
    ),
    "4_bakery_with_gambling_example": (
        "Bakery mentioning gambling only as an example",
        lambda r: "gambling" not in cats(r) and "food" in cats(r),
    ),
}


def cats(result):
    return [f["category_id"] for f in result["findings"]]


def main():
    failures = 0
    for name, (label, check) in SCENARIOS.items():
        filename = f"{name}.{EXT}"
        with open(os.path.join(SAMPLES, filename), "rb") as fh:
            text = extract_text(filename, fh.read())
        try:
            result = analyze_document(text, filename)
        except AnalysisError as exc:
            sys.exit(f"Cannot run scenarios: {exc.message}")
        ok = bool(check(result))
        failures += 0 if ok else 1
        print(f"\n=== {label} [{'PASS' if ok else 'FAIL'}] ===")
        print("Overall:", result["overall"]["headline"])
        for f in result["findings"]:
            print(f"  FLAGGED  {f['activity_name']:<45} {f['classification']:<10} verified_excerpt={f['excerpt_verified']}")
        for m in result["not_flagged_mentions"]:
            print(f"  IGNORED  {m['activity_name']:<45} {m['involvement']}")
    print(f"\n{len(SCENARIOS) - failures}/{len(SCENARIOS)} scenarios behaved as expected")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
