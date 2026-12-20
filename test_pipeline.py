"""Pipeline tests. These use a fake OpenAI client, so they verify extraction, validation, rule
joining, counting and error handling - NOT the quality of the real model's judgement. For that,
run scripts/run_scenarios.py with a real API key."""

import io
import json
import os
import sys
from types import SimpleNamespace

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import app as app_module  # noqa: E402
from analyzer import analyze_document, build_response_schema, load_rules  # noqa: E402
from extraction import ExtractionError, extract_text  # noqa: E402

SAMPLES = os.path.join(os.path.dirname(__file__), "..", "..", "samples")


def sample(name):
    with open(os.path.join(SAMPLES, name), "rb") as fh:
        return fh.read()


class FakeClient:
    """Mimics client.chat.completions.create returning a canned JSON payload."""

    def __init__(self, payload):
        self.payload = payload
        self.calls = []
        self.chat = SimpleNamespace(completions=SimpleNamespace(create=self._create))

    def _create(self, **kwargs):
        self.calls.append(kwargs)
        msg = SimpleNamespace(content=json.dumps(self.payload), refusal=None)
        return SimpleNamespace(choices=[SimpleNamespace(message=msg)])


def activity(category_id, involvement, excerpt, classification=None, **kw):
    return {
        "category_id": category_id,
        "involvement": involvement,
        "excerpt": excerpt,
        "reasoning": kw.get("reasoning", "r"),
        "classification": classification,
        "recommended_action": kw.get("action"),
        "uncertainty": kw.get("uncertainty"),
        "confidence": "high",
    }


def payload(activities, **kw):
    return {
        "business_summary": "summary",
        "activities": activities,
        "uncovered_activities": kw.get("uncovered", []),
        "recommendations": ["do x"],
        "information_gaps": [],
    }


# ---------------- extraction ----------------

@pytest.mark.parametrize("ext", ["pdf", "docx"])
@pytest.mark.parametrize(
    "name,needle",
    [
        ("1_restaurant_proposal", "Mezze"),
        ("2_online_gambling_proposal", "roulette"),
        ("3_alcohol_distribution_proposal", "Jebel"),
        ("4_bakery_with_gambling_example", "sourdough"),
    ],
)
def test_extracts_all_samples(name, needle, ext):
    text = extract_text(f"{name}.{ext}", sample(f"{name}.{ext}"))
    assert needle in text


def test_rejects_unsupported_extension():
    with pytest.raises(ExtractionError) as e:
        extract_text("notes.txt", b"hello world" * 10)
    assert e.value.code == "unsupported_format"


def test_rejects_renamed_file():
    with pytest.raises(ExtractionError) as e:
        extract_text("fake.pdf", b"this is not a pdf at all" * 5)
    assert e.value.code == "unreadable_file"


def test_rejects_corrupt_docx():
    with pytest.raises(ExtractionError) as e:
        extract_text("bad.docx", b"PK\x03\x04garbage" * 20)
    assert e.value.code == "unreadable_file"


def test_rejects_empty_file_and_blank_pdf():
    with pytest.raises(ExtractionError) as e:
        extract_text("a.pdf", b"")
    assert e.value.code == "empty_file"

    import pymupdf

    pdf = pymupdf.open()
    pdf.new_page()
    blank = pdf.tobytes()
    with pytest.raises(ExtractionError) as e:
        extract_text("blank.pdf", blank)
    assert e.value.code == "empty_document"


def test_rejects_oversize():
    with pytest.raises(ExtractionError) as e:
        extract_text("big.pdf", b"%PDF-" + b"0" * (11 * 1024 * 1024))
    assert e.value.code == "file_too_large"


# ---------------- schema + analysis post-processing ----------------

def test_schema_is_strict_compatible():
    schema = build_response_schema(load_rules())

    def walk(node):
        if isinstance(node, dict):
            if node.get("type") == "object":
                assert node["additionalProperties"] is False
                assert set(node["required"]) == set(node["properties"])
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for v in node:
                walk(v)

    walk(schema)


def test_passing_mention_is_not_flagged():
    text = "We sell bread. Unlike a casino, we rely on quality. We will never offer betting."
    ai = payload(
        [
            activity("food", "core_business_activity", "We sell bread.", "regulated", action="Get a food permit."),
            activity("gambling", "hypothetical_or_example", "Unlike a casino, we rely on quality."),
        ]
    )
    result = analyze_document(text, "x.pdf", client=FakeClient(ai))
    cats = [f["category_id"] for f in result["findings"]]
    assert cats == ["food"]
    assert result["not_flagged_mentions"][0]["category_id"] == "gambling"
    assert result["overall"]["flagged_count"] == 0
    assert result["overall"]["level"] == "approvals_required"


def test_gambling_core_is_red_and_counts():
    text = "We run a real-money online casino. We also sell t-shirts."
    ai = payload(
        [
            activity("retail", "supporting_activity", "We also sell t-shirts.", "no_issue"),
            activity("gambling", "core_business_activity", "We run a real-money online casino.", "prohibited"),
        ]
    )
    r = analyze_document(text, "g.docx", client=FakeClient(ai))
    assert r["findings"][0]["category_id"] == "gambling"  # sorted by severity
    assert r["overall"]["level"] == "serious_concerns"
    assert r["overall"]["flagged_count"] == 1
    assert r["overall"]["no_issue_count"] == 1


def test_authority_and_url_come_from_rules_not_model():
    rules = load_rules()
    gambling = next(c for c in rules["categories"] if c["id"] == "gambling")
    ai = payload([activity("gambling", "core_business_activity", "casino", "prohibited")])
    # model tries to smuggle an invented URL into free text fields; structured fields are ignored
    ai["activities"][0]["recommended_action"] = "See https://fake.example/law"
    r = analyze_document("we run a casino", client=FakeClient(ai))
    f = r["findings"][0]
    assert f["reference_url"] == gambling["reference_url"]
    assert f["regulatory_authorities"] == gambling["regulatory_authorities"]


def test_out_of_range_classification_falls_back_to_default():
    ai = payload([activity("gambling", "core_business_activity", "casino", "no_issue")])
    r = analyze_document("we run a casino", client=FakeClient(ai))
    assert r["findings"][0]["classification"] == "prohibited"
    assert r["findings"][0]["system_note"]


def test_excerpt_verification_flag():
    ai = payload([activity("food", "core_business_activity", "not in the document at all", "regulated")])
    r = analyze_document("We open a restaurant in Dubai next year.", client=FakeClient(ai))
    assert r["findings"][0]["excerpt_verified"] is False
    assert r["warnings"]


def test_duplicate_category_findings_are_merged():
    ai = payload(
        [
            activity("food", "core_business_activity", "restaurant", "regulated"),
            activity("food", "supporting_activity", "catering", "regulated"),
        ]
    )
    r = analyze_document("restaurant and catering", client=FakeClient(ai))
    assert len(r["findings"]) == 1


def test_inconclusive_when_nothing_found():
    r = analyze_document("A consultancy offering strategy workshops.", client=FakeClient(payload([])))
    assert r["overall"]["level"] == "inconclusive"
    assert r["disclaimer"]


def test_long_documents_are_truncated():
    r = analyze_document("word " * 40_000, client=FakeClient(payload([])))
    assert r["truncated"] is True


# ---------------- HTTP layer ----------------

@pytest.fixture()
def client():
    app_module.app.config["TESTING"] = True
    return app_module.app.test_client()


def test_health(client):
    assert client.get("/api/health").status_code == 200


def test_upload_endpoint_success_and_errors(client):
    data = {"file": (io.BytesIO(sample("1_restaurant_proposal.pdf")), "1_restaurant_proposal.pdf")}
    r = client.post("/api/upload", data=data, content_type="multipart/form-data")
    assert r.status_code == 200 and "Mezze" in r.get_json()["text"]

    r = client.post("/api/upload", data={}, content_type="multipart/form-data")
    assert r.status_code == 400 and r.get_json()["error"]["code"] == "no_file"

    r = client.post("/api/upload", data={"file": (io.BytesIO(b"hi" * 50), "a.txt")}, content_type="multipart/form-data")
    assert r.status_code == 415


def test_analyze_requires_text(client):
    r = client.post("/api/analyze", json={"text": "  "})
    assert r.status_code == 400


def test_analyze_without_api_key_is_a_clear_error(client, monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    r = client.post("/api/analyze", json={"text": "We open a restaurant in Dubai.", "filename": "a.pdf"})
    assert r.status_code == 503
    assert r.get_json()["error"]["code"] == "missing_api_key"


def test_analyze_maps_openai_errors(client, monkeypatch):
    import openai

    class Boom:
        def __init__(self, exc):
            self.chat = SimpleNamespace(completions=SimpleNamespace(create=self._c))
            self.exc = exc

        def _c(self, **kw):
            raise self.exc

    exc = openai.RateLimitError.__new__(openai.RateLimitError)  # bypass HTTP-response plumbing
    import analyzer

    monkeypatch.setattr(analyzer, "_get_client", lambda: Boom(exc))
    r = client.post("/api/analyze", json={"text": "We open a restaurant in Dubai."})
    assert r.status_code == 429 and r.get_json()["error"]["code"] == "rate_limited"


def test_rules_endpoint(client):
    r = client.get("/api/rules")
    assert len(r.get_json()["categories"]) == 10


def test_rules_file_integrity():
    rules = load_rules()
    assert len(rules["categories"]) == 10
    ids = set()
    for c in rules["categories"]:
        assert c["id"] not in ids
        ids.add(c["id"])
        assert c["default_classification"] in rules["classifications"]
        assert c["default_classification"] in c["allowed_classifications"]
        assert c["reference_url"].startswith("https://")
        assert c["verification"]["status"] in rules["meta"]["verification_levels"]
        for key in ["keywords", "regulatory_authorities", "licensing_requirements", "explanation"]:
            assert c[key]
