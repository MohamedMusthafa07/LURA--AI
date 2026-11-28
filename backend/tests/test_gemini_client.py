"""Tests the Gemini HTTP client against a mocked transport (no real network call)."""
import asyncio

import httpx

from app import gemini


def run(coro):
    return asyncio.run(coro)


class FakeClient:
    def __init__(self, response=None, exc=None):
        self.response, self.exc, self.last = response, exc, None

    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        return False

    async def post(self, url, json=None, headers=None):
        self.last = (url, json, headers)
        if self.exc:
            raise self.exc
        return self.response


def make(monkeypatch, response=None, exc=None):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    fake = FakeClient(response, exc)
    monkeypatch.setattr(gemini.httpx, "AsyncClient", lambda **kw: fake)
    return fake


def test_missing_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    try:
        run(gemini.generate_reply("sys", [], "hi"))
        assert False
    except gemini.GeminiError as e:
        assert e.code == "gemini_not_configured" and e.status == 503


def test_success_and_request_shape(monkeypatch):
    resp = httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": "Hello"}]}}]})
    fake = make(monkeypatch, resp)
    out = run(gemini.generate_reply("sys", [{"role": "assistant", "content": "prev"}], "hi"))
    assert out == "Hello"
    url, payload, headers = fake.last
    assert ":generateContent" in url and headers["x-goog-api-key"] == "test-key"
    assert "key=" not in url  # key is sent in a header, never in the URL
    assert payload["contents"][0]["role"] == "model" and payload["contents"][-1]["role"] == "user"
    assert payload["systemInstruction"]["parts"][0]["text"] == "sys"


def test_http_errors(monkeypatch):
    make(monkeypatch, httpx.Response(429, json={"error": {"message": "quota"}}))
    try:
        run(gemini.generate_reply("s", [], "hi")); assert False
    except gemini.GeminiError as e:
        assert e.code == "gemini_rate_limited" and e.status == 429

    make(monkeypatch, httpx.Response(400, json={"error": {"message": "API key not valid"}}))
    try:
        run(gemini.generate_reply("s", [], "hi")); assert False
    except gemini.GeminiError as e:
        assert e.code == "gemini_bad_key"


def test_empty_and_network_failure(monkeypatch):
    make(monkeypatch, httpx.Response(200, json={"candidates": []}))
    try:
        run(gemini.generate_reply("s", [], "hi")); assert False
    except gemini.GeminiError as e:
        assert e.code == "gemini_empty"

    make(monkeypatch, exc=httpx.ConnectError("down"))
    try:
        run(gemini.generate_reply("s", [], "hi")); assert False
    except gemini.GeminiError as e:
        assert e.code == "gemini_unreachable"
