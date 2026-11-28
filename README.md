# LURA — Speak. Discover. Apply. Improve Your Life.

Multilingual (English / Tamil) assistant that helps people in India find government schemes and scholarships, check eligibility and learn how to apply.

**Main flow:** you speak → browser speech-to-text → LURA finds matching schemes → explains benefits, eligibility and how to apply in simple words → the answer is read aloud.
This works **without any API key**. Gemini is optional and only rewrites the same verified scheme data in friendlier language.

> Scheme records are compiled from the official portals linked in each record and are marked **not yet verified**. Confirm on the official website before applying. LURA is a hackathon prototype, not a government service.

## Option A — Docker (no secrets needed)

```powershell
docker compose up --build
```
Open **http://localhost:8080**. API docs: http://localhost:8000/docs.
No `.env` is required. To add optional keys, copy `.env.example` to `.env` (project root) and fill only what you need, then run `docker compose up --build` again (Supabase values are baked in at build time).

## Option B — VS Code, without Docker (Windows PowerShell)

Backend (terminal 1):
```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
If PowerShell blocks activation: `Set-ExecutionPolicy -Scope Process Bypass`.

Frontend (terminal 2):
```powershell
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** (Vite forwards `/api` to the backend on port 8000).

macOS/Linux: activate with `source .venv/bin/activate`.

## Optional services

| Feature | Needs | Without it |
|---|---|---|
| Voice input / spoken answers | A supported browser (see `docs/VOICE_AND_BROWSERS.md`) | Type the question; text answers still work |
| Gemini explanations | `GEMINI_API_KEY` in `backend/.env` | Answers are built from the scheme data (clearly labelled) |
| Login, saved schemes, tracker, profile, recommendations | Supabase project + `database/schema.sql` + `frontend/.env` | Login page shows a "not set up" message; everything else works |

### Gemini (optional)
Copy `backend/.env.example` to `backend/.env`, set `GEMINI_API_KEY`, restart the backend. `GEMINI_MODEL` defaults to `gemini-2.5-flash`; change it if Google retires that name. The key is only ever used by the backend.

### Supabase (optional)
1. Create a project at supabase.com.
2. SQL Editor → run `database/schema.sql` (tables, Row Level Security, signup trigger).
3. Copy `frontend/.env.example` to `frontend/.env`, fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Project Settings → API). The anon key is meant for browsers; Row Level Security protects the data.
4. Optional: copy the service role key into `backend/.env` (never the frontend) and run `python scripts/seed_supabase.py` to load scheme data into the `schemes` table. The app itself serves schemes from `backend/data/schemes.json`.
5. Authentication → Providers → Email: choose whether email confirmation is required.
6. Optional isolation check: run `database/rls_isolation_test.sql` in the SQL Editor (rolls back; shows PASS or an error).

## Tests
```powershell
cd backend ; python -m pytest -q        # 30 backend tests (no network, Gemini is mocked)
cd frontend ; npm test                  # 10 frontend tests
cd frontend ; npm run build             # type-check + production build
```

## Project layout
`frontend/` React + Vite + TypeScript + Tailwind · `backend/` FastAPI (schemes, rule-based eligibility, chat) · `database/` Supabase SQL · `docs/` notes · `PROJECT_STATUS.md` honest status.

## Manual deployment (not automated)
Backend: any host that runs a Docker image or `uvicorn app.main:app --host 0.0.0.0 --port $PORT`; set `GEMINI_API_KEY` (optional) and `CORS_ORIGINS` to your frontend URL.
Frontend: `npm run build`, upload `dist/` to a static host, and set `VITE_API_URL` to the backend origin before building. **Serve over HTTPS**, otherwise the microphone will not work (localhost is the only exception).
