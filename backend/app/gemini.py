from typing import Any

import httpx

from .config import get_settings

API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models"


class GeminiError(Exception):
    def __init__(self, code: str, message: str, status: int = 502) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status


async def generate_reply(system_prompt: str, history: list[dict[str, str]], message: str) -> str:
    settings = get_settings()
    if not settings.gemini_api_key:
        raise GeminiError(
            "gemini_not_configured",
            "The AI assistant is not configured. Add GEMINI_API_KEY to backend/.env and restart the backend.",
            503,
        )

    contents: list[dict[str, Any]] = []
    for turn in history:
        role = "user" if turn["role"] == "user" else "model"
        contents.append({"role": role, "parts": [{"text": turn["content"]}]})
    contents.append({"role": "user", "parts": [{"text": message}]})

    payload = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.2, "maxOutputTokens": 1024},
    }
    url = f"{API_ROOT}/{settings.gemini_model}:generateContent"
    headers = {"x-goog-api-key": settings.gemini_api_key, "Content-Type": "application/json"}

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(url, json=payload, headers=headers)
    except httpx.HTTPError as exc:
        raise GeminiError("gemini_unreachable", f"Could not reach the Gemini API ({type(exc).__name__}). Check your internet connection.") from exc

    if resp.status_code != 200:
        detail = ""
        try:
            detail = resp.json().get("error", {}).get("message", "")
        except ValueError:
            pass
        if resp.status_code in (400, 401, 403) and "key" in detail.lower():
            raise GeminiError("gemini_bad_key", "The Gemini API key was rejected. Check GEMINI_API_KEY in backend/.env.", 502)
        if resp.status_code == 429:
            raise GeminiError("gemini_rate_limited", "The Gemini API rate limit was reached. Please wait a moment and try again.", 429)
        raise GeminiError("gemini_error", f"The Gemini API returned an error (HTTP {resp.status_code}). {detail}".strip(), 502)

    try:
        data = resp.json()
        parts = data["candidates"][0]["content"]["parts"]
        text = "".join(p.get("text", "") for p in parts).strip()
    except (KeyError, IndexError, ValueError, TypeError):
        text = ""
    if not text:
        raise GeminiError("gemini_empty", "The Gemini API returned no answer (it may have been blocked). Try rephrasing your question.")
    return text
