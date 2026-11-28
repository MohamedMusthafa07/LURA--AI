from typing import Literal, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import eligibility, gemini, schemes
from .local_answer import build_local_reply
from .config import get_settings

app = FastAPI(title="LURA API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


class ProfileIn(BaseModel):
    age: Optional[int] = Field(default=None, ge=0, le=120)
    gender: Optional[Literal["male", "female", "other"]] = None
    state: Optional[str] = Field(default=None, max_length=60)
    occupation: Optional[
        Literal["student", "farmer", "worker", "self_employed", "homemaker", "unemployed", "retired", "other"]
    ] = None
    annual_income: Optional[int] = Field(default=None, ge=0, le=1_000_000_000)
    owns_land: Optional[bool] = None


class EligibilityIn(BaseModel):
    scheme_id: str = Field(min_length=1, max_length=80)
    profile: ProfileIn


class RecommendIn(BaseModel):
    profile: ProfileIn


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=4000)


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    language: Literal["en", "ta"] = "en"
    history: list[ChatTurn] = Field(default_factory=list, max_length=12)


@app.get("/api/health")
def health():
    s = get_settings()
    return {
        "status": "ok",
        "schemes_loaded": len(schemes.all_schemes()),
        "gemini_configured": bool(s.gemini_api_key),
    }


@app.get("/api/schemes")
def list_schemes(
    q: str = Query("", max_length=100),
    category: str = Query("", max_length=60),
    level: str = Query("", max_length=20),
    state: str = Query("", max_length=60),
):
    items = schemes.search_schemes(q=q, category=category, level=level, state=state)
    return {"count": len(items), "dataset_note": schemes.dataset_note(), "schemes": items}


@app.get("/api/schemes/{scheme_id}")
def scheme_detail(scheme_id: str):
    s = schemes.get_scheme(scheme_id)
    if not s:
        raise HTTPException(404, detail={"code": "not_found", "message": "Scheme not found."})
    return s


@app.post("/api/eligibility")
def check_eligibility(body: EligibilityIn):
    s = schemes.get_scheme(body.scheme_id)
    if not s:
        raise HTTPException(404, detail={"code": "not_found", "message": "Scheme not found."})
    return eligibility.evaluate(s, body.profile.model_dump())


@app.post("/api/recommend")
def recommend(body: RecommendIn):
    profile = body.profile.model_dump()
    ranked = []
    for s in schemes.all_schemes():
        r = eligibility.evaluate(s, profile)
        if r["result"] == eligibility.RESULT_NOT_ELIGIBLE:
            continue
        met = sum(1 for c in r["checks"] if c["status"] == "met")
        rank = 0 if r["result"] == eligibility.RESULT_ELIGIBLE else 1
        ranked.append((rank, -met, s["name"], s, r["result"]))
    ranked.sort(key=lambda x: (x[0], x[1], x[2]))
    return {
        "recommendations": [{"scheme": s, "result": res} for _, _, _, s, res in ranked[:6]]
    }


def _scheme_context(s: dict) -> str:
    lines = [
        f"SCHEME: {s['name']} (id: {s['id']})",
        f"Level: {s['level']}" + (f" - {s['state']}" if s.get("state") else ""),
        f"Category: {s['category']}",
        f"Description: {s['description']}",
        "Eligibility: " + " | ".join(s["eligibility"]),
        "Benefits: " + " | ".join(s["benefits"]),
        "Documents: " + ", ".join(s["documents"]),
        "How to apply: " + " | ".join(s["how_to_apply"]),
        f"Official website: {s['official_url']}",
        "Data status: NOT yet verified against the live portal"
        if s.get("verification_status") != "verified"
        else f"Data status: verified on {s.get('last_verified')}",
    ]
    return "\n".join(lines)


def build_system_prompt(language: str, matched: list[dict]) -> str:
    lang_name = "Tamil (தமிழ்)" if language == "ta" else "English"
    if matched:
        context = "\n\n".join(_scheme_context(s) for s in matched)
    else:
        names = "; ".join(f"{s['name']} ({s['category']})" for s in schemes.all_schemes())
        context = "No detailed scheme matched the question. Schemes in the LURA catalogue: " + names
    return (
        "You are LURA, a friendly assistant that explains Indian government schemes and scholarships "
        "to people with limited digital knowledge.\n"
        f"Reply in {lang_name}, in short, simple sentences. Use at most about 150 words.\n"
        "STRICT RULES:\n"
        "1. Use ONLY the verified scheme information provided below. Never invent scheme names, amounts, "
        "dates, eligibility rules, documents or website links.\n"
        "2. If the information needed is not below, say you do not have it and suggest checking the official website.\n"
        "3. Never decide whether the user is eligible. Explain the published criteria and tell the user to "
        "use the Eligibility Checker in LURA and confirm on the official website.\n"
        "4. Mention when the data is marked as not yet verified.\n"
        "5. When you mention a scheme, include its official website exactly as given below.\n\n"
        "SCHEME INFORMATION:\n" + context
    )


NO_KEY_NOTICE = (
    "Gemini is not set up, so this answer comes straight from the LURA scheme data. "
    "Add GEMINI_API_KEY to enable AI-written explanations."
)


@app.post("/api/chat")
async def chat(body: ChatIn):
    """Scheme discovery always works. Gemini (when configured) only rewrites verified data in simple
    language; if it is missing or fails, the answer is built locally from the same verified data."""
    matched = schemes.retrieve_for_chat(body.message)
    system_prompt = build_system_prompt(body.language, matched)
    history = [t.model_dump() for t in body.history[-6:]]
    mode = "gemini"
    notice = None
    try:
        reply = await gemini.generate_reply(system_prompt, history, body.message)
    except gemini.GeminiError as exc:
        mode = "local"
        reply = build_local_reply(matched, body.language)
        message = NO_KEY_NOTICE if exc.code == "gemini_not_configured" else exc.message
        notice = {"code": exc.code, "message": message}
    return {
        "reply": reply,
        "language": body.language,
        "mode": mode,
        "notice": notice,
        "sources": [
            {"id": s["id"], "name": s["name"], "official_url": s["official_url"]} for s in matched
        ],
    }
