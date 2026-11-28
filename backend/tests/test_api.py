
from fastapi.testclient import TestClient

from app import gemini, schemes
from app.main import app

client = TestClient(app)


# ---------- dataset ----------
def test_dataset_integrity():
    items = schemes.all_schemes()
    assert 10 <= len(items) <= 15
    ids = [s["id"] for s in items]
    assert len(ids) == len(set(ids))
    for s in items:
        for field in ("name", "description", "category", "level", "eligibility", "benefits",
                      "documents", "how_to_apply", "official_url", "source"):
            assert s[field], f"{s['id']} missing {field}"
        assert s["official_url"].startswith("https://")
        assert s["level"] in ("Central", "State")
        assert s["verification_status"] == "unverified" and s["last_verified"] is None


def test_mix_of_central_and_state():
    levels = {s["level"] for s in schemes.all_schemes()}
    assert levels == {"Central", "State"}
    assert any(s["state"] == "Tamil Nadu" for s in schemes.all_schemes())


# ---------- search & filters ----------
def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200 and r.json()["schemes_loaded"] >= 10


def test_list_all():
    r = client.get("/api/schemes")
    assert r.status_code == 200
    assert r.json()["count"] == len(schemes.all_schemes())


def test_search_keyword():
    r = client.get("/api/schemes", params={"q": "farmer"})
    names = [s["id"] for s in r.json()["schemes"]]
    assert "pm-kisan" in names and "pmfby" in names
    assert "pmuy" not in names


def test_search_no_results():
    r = client.get("/api/schemes", params={"q": "zzzznotascheme"})
    assert r.json()["count"] == 0


def test_filter_category_and_level():
    r = client.get("/api/schemes", params={"category": "Health", "level": "State"})
    assert [s["id"] for s in r.json()["schemes"]] == ["cmchis"]
    r = client.get("/api/schemes", params={"level": "Central"})
    assert all(s["level"] == "Central" for s in r.json()["schemes"])


def test_scheme_detail_and_404():
    assert client.get("/api/schemes/pm-kisan").json()["name"].startswith("PM-KISAN")
    r = client.get("/api/schemes/nope")
    assert r.status_code == 404 and r.json()["detail"]["code"] == "not_found"


# ---------- eligibility ----------
def elig(scheme_id, **profile):
    r = client.post("/api/eligibility", json={"scheme_id": scheme_id, "profile": profile})
    assert r.status_code == 200
    return r.json()


def test_eligible_when_all_rules_met():
    r = elig("apy", age=30)
    assert r["result"] == "likely_eligible"


def test_not_eligible_when_rule_fails():
    r = elig("apy", age=45)
    assert r["result"] == "likely_not_eligible"
    assert r["checks"][0]["status"] == "not_met"


def test_insufficient_when_field_missing():
    assert elig("apy")["result"] == "insufficient_information"


def test_not_eligible_beats_missing():
    r = elig("magalir-urimai", gender="male")
    assert r["result"] == "likely_not_eligible"


def test_multi_rule_scheme_tamil_nadu_woman():
    r = elig("magalir-urimai", gender="female", state="Tamil Nadu", age=35, annual_income=100000)
    assert r["result"] == "likely_eligible" and r["manual_checks"]
    r = elig("magalir-urimai", gender="female", state="Kerala", age=35, annual_income=100000)
    assert r["result"] == "likely_not_eligible"
    r = elig("cmchis", state="tamil nadu", annual_income=120000)
    assert r["result"] == "likely_eligible"  # boundary value and case-insensitive state
    r = elig("cmchis", state="Tamil Nadu", annual_income=120001)
    assert r["result"] == "likely_not_eligible"


def test_scheme_without_rules_is_never_auto_eligible():
    r = elig("pm-jay", age=30, annual_income=0)
    assert r["result"] == "insufficient_information" and r["has_rules"] is False


def test_in_operator_and_bool_rule():
    assert elig("pm-vishwakarma", age=30, occupation="worker")["result"] == "likely_eligible"
    assert elig("pm-vishwakarma", age=30, occupation="student")["result"] == "likely_not_eligible"
    assert elig("pm-kisan", owns_land=True)["result"] == "likely_eligible"
    assert elig("pm-kisan", owns_land=False)["result"] == "likely_not_eligible"


def test_eligibility_validation_and_unknown_scheme():
    r = client.post("/api/eligibility", json={"scheme_id": "apy", "profile": {"age": 500}})
    assert r.status_code == 422
    r = client.post("/api/eligibility", json={"scheme_id": "apy", "profile": {"gender": "robot"}})
    assert r.status_code == 422
    r = client.post("/api/eligibility", json={"scheme_id": "ghost", "profile": {}})
    assert r.status_code == 404


def test_recommend_excludes_not_eligible():
    r = client.post("/api/recommend", json={"profile": {"age": 20, "gender": "female", "state": "Tamil Nadu", "occupation": "student", "annual_income": 80000}})
    ids = [x["scheme"]["id"] for x in r.json()["recommendations"]]
    assert "pudhumai-penn" in ids and "nsp" in ids
    assert "pmfby" not in ids


# ---------- chat / Gemini ----------
def test_chat_without_key_still_discovers_schemes(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    r = client.post("/api/chat", json={"message": "What schemes are there for farmers?", "language": "en"})
    body = r.json()
    assert r.status_code == 200
    assert body["mode"] == "local"
    assert body["notice"]["code"] == "gemini_not_configured"
    assert "PM-KISAN" in body["reply"] and "Benefit:" in body["reply"] and "How to apply:" in body["reply"]
    assert any(s["id"] == "pm-kisan" for s in body["sources"])


def test_chat_without_key_tamil_question(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    r = client.post("/api/chat", json={"message": "விவசாயிகளுக்கு என்ன திட்டம் உள்ளது?", "language": "ta"})
    body = r.json()
    assert r.status_code == 200 and body["mode"] == "local"
    assert "பலன்:" in body["reply"] and "PM-KISAN" in body["reply"]


def test_chat_without_key_no_match(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    r = client.post("/api/chat", json={"message": "zzzzqqqq", "language": "en"})
    body = r.json()
    assert r.status_code == 200 and body["sources"] == [] and "could not find" in body["reply"]


def test_chat_validation():
    assert client.post("/api/chat", json={"message": "", "language": "en"}).status_code == 422
    assert client.post("/api/chat", json={"message": "hi", "language": "fr"}).status_code == 422


def test_chat_passes_verified_scheme_data_to_model(monkeypatch):
    captured = {}

    async def fake(system_prompt, history, message):
        captured["system"] = system_prompt
        captured["message"] = message
        return "mocked reply"

    monkeypatch.setattr(gemini, "generate_reply", fake)
    r = client.post("/api/chat", json={"message": "Tell me about farmer schemes", "language": "ta"})
    body = r.json()
    assert r.status_code == 200 and body["reply"] == "mocked reply"
    assert "https://pmkisan.gov.in" in captured["system"]
    assert "Tamil" in captured["system"]
    assert "Never decide whether the user is eligible" in captured["system"]
    assert any(s["id"] == "pm-kisan" for s in body["sources"])


def test_chat_tamil_question_retrieval(monkeypatch):
    seen = {}

    async def fake(system_prompt, history, message):
        seen["system"] = system_prompt
        return "ok"

    monkeypatch.setattr(gemini, "generate_reply", fake)
    client.post("/api/chat", json={"message": "விவசாயிகளுக்கு என்ன திட்டம் உள்ளது?", "language": "ta"})
    assert "PM-KISAN" in seen["system"]


def test_chat_upstream_failure_falls_back_to_local(monkeypatch):
    async def boom(*a, **k):
        raise gemini.GeminiError("gemini_error", "The Gemini API returned an error (HTTP 500).", 502)

    monkeypatch.setattr(gemini, "generate_reply", boom)
    r = client.post("/api/chat", json={"message": "health insurance", "language": "en"})
    body = r.json()
    assert r.status_code == 200 and body["mode"] == "local"
    assert body["notice"]["code"] == "gemini_error"
    assert body["reply"]


def test_chat_with_gemini_reports_gemini_mode(monkeypatch):
    async def fake(*a, **k):
        return "ok"

    monkeypatch.setattr(gemini, "generate_reply", fake)
    body = client.post("/api/chat", json={"message": "farmer", "language": "en"}).json()
    assert body["mode"] == "gemini" and body["notice"] is None


def test_tamil_search_terms_are_mapped():
    r = client.get("/api/schemes", params={"q": "விவசாயி"})
    ids = [s["id"] for s in r.json()["schemes"]]
    assert "pm-kisan" in ids
