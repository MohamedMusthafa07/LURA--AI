# LURA — Project status (updated 2026-11-28)

Only items marked **Verified** were actually run in the build sandbox (Linux, Node 22, Python 3.12, no browser, no Docker, no API keys).

## Round 2 requirements
| Requirement | Status |
|---|---|
| Voice → STT → scheme discovery → simple explanation → spoken reply | **Code complete.** Discovery + explanation verified over HTTP (English and Tamil, no key). Microphone and speech output **NOT verified**: no browser available here. Test in Chrome/Edge. |
| Recognised question displayed | Implemented (shown as "You said (voice)"). Not browser-tested. |
| Clear fallback when voice unavailable | Implemented (message + text box). Not browser-tested. |
| Gemini optional | **Verified** (pytest + live HTTP smoke test without key: `mode: local`, notice shown). |
| `docker compose up` with no `.env` | Files written (compose, 2 Dockerfiles, nginx, `.env.example`). Compose YAML parses. **`docker compose up` NOT run** (Docker not installed in sandbox). |
| Works without Supabase/Gemini secrets | **Verified** without Docker: backend + built frontend served, `/api` proxy, search, eligibility, chat all respond. |
| Document mic permission / HTTPS | Done: `docs/VOICE_AND_BROWSERS.md`, README. |

## Completed and verified
- Backend: 14 schemes, search + category/level/state filters, rule-based eligibility, recommendations, chat with local fallback, Gemini client. **30 pytest tests pass** (Gemini is mocked; no real Gemini call has been made).
- Frontend: **10 vitest tests pass; `tsc` + `vite build` succeed**; app served and reached the backend through the proxy.
- Tamil/English dictionaries have identical keys (enforced by a test).

## Implemented but NOT verified
- Docker Compose startup (never run).
- Voice input / speech output in a real browser.
- Mobile layout (responsive Tailwind classes used, never viewed on a device).
- Supabase: login, profile, saved schemes, tracker, Row Level Security. No credentials were available, the SQL has not been executed, and `database/rls_isolation_test.sql` has not been run. Cross-user isolation is therefore **untested**.
- Real Gemini responses.
- `scripts/seed_supabase.py` (only `--dry-run` was run).

## Missing / not done
- Scheme records are **not verified against live portals** (`last_verified` is null; shown as "Not yet verified" in the UI). Some details (amounts, rules) may be outdated. The Tamil Nadu women's scheme links to the general state portal because no specific page URL was confirmed.
- Scheme text is English only; there is no Tamil translation of scheme content.
- No load testing; no concurrent-user claims are made.
- Chat history is not saved.
- No rate limiting on `/api/chat` (add before public deployment).

## Known limitations
- Tamil answers without Gemini mix Tamil labels with English scheme text; a Tamil voice reading English words may sound odd.
- Chrome/Edge speech recognition needs internet. Firefox has no speech recognition.
- iOS Safari may block automatic speech after an async request.
- Retrieval is keyword-based (plus a small Tamil synonym list), not semantic.

## Needs credentials
Gemini explanations (`GEMINI_API_KEY`); login, saved schemes, tracker, profile, recommendations (Supabase URL + anon key + `database/schema.sql`).

## Works without credentials
Landing page, language switch, scheme search and filters, scheme details, eligibility checker, voice/text assistant with local answers, spoken replies (browser permitting).

## Next steps for the owner
1. `docker compose up --build`, open http://localhost:8080 and confirm the page loads.
2. In Chrome: Assistant → microphone → ask "What schemes are there for farmers?" → confirm text and speech.
3. Try Tamil (`தமிழ்`) and a device without a Tamil voice.
4. Optionally add Gemini / Supabase keys, run `rls_isolation_test.sql`, and test two accounts.
5. Verify each scheme on its official site and fill in `last_verified` in `backend/data/schemes.json`.
