LURA — Speak. Discover. Apply. Improve Your Life.

LURA is a voice-first, bilingual (English / Tamil) web assistant that helps people in India find government schemes and scholarships, check whether they are eligible, and understand how to apply, in simple words.

Live demo: https://starlit-otter-cf2c96.netlify.app
Backend API docs: https://lura-ai.onrender.com/docs (free hosting: the first request can take up to a minute while the server wakes up)

Important: The scheme records are compiled from the official portals linked in each record and are marked not yet verified. Always confirm details on the official website before applying. LURA is a hackathon prototype, not a government service.

Project Overview

I built LURA as a full-stack prototype that turns a spoken question into a clear, actionable answer.

Main flow: you speak → browser speech-to-text → LURA finds matching schemes → it explains the benefits, eligibility and how to apply → the answer is read aloud.

The core experience works without any API key. Gemini is optional and only rewrites the same scheme data in friendlier language, so the answers never depend on a paid service being available.

Problem Statement

Many students, farmers and families in India qualify for government schemes and scholarships but never apply. The information is spread across many portals, written in formal language, and often available only in English. People with limited reading ability or limited internet experience are affected the most.

LURA tries to reduce that gap by letting a person simply ask a question by voice, in English or Tamil, and get a short, plain-language answer with the official link to apply.

Current Status

This is where the project stands today.

Area	Status	Notes
Frontend (React + Vite + TypeScript + Tailwind)	Working	Production build passes type-check and build
Backend (FastAPI)	Working	Schemes, rule-based eligibility and chat endpoints
Scheme search and details	Working	Served from backend/data/schemes.json
Login and signup (Supabase)	Working	Email and password; email confirmation is off for testing
Saved schemes, tracker, profile	Included	Stored in Supabase with Row Level Security
Voice input and spoken answers	Included	Uses the browser speech APIs; best in Chrome or Edge over HTTPS
English / Tamil interface	Included	Language switch in the app
Gemini rewriting	Optional, not enabled in the live demo	The app falls back to answers built from the scheme data
Docker setup	Files included	The live demo was run without Docker
Automated tests	Included	30 backend tests and 10 frontend tests (see the Tests section)
Deployment	Live	Frontend on Netlify, backend on Render (free plan), database and auth on Supabase
Known limitations
Scheme data is a small hand-compiled set and is not yet verified against the official portals.
The free backend host sleeps when idle, so the first request after a pause is slow.
Voice recognition depends on the browser; unsupported browsers fall back to typed questions.
Eligibility checks are rule-based and simple, so they can miss edge cases.
Only English and Tamil are supported at the moment.
Tech Stack
Layer	Technology
Frontend	React, Vite, TypeScript, Tailwind CSS
Backend	Python, FastAPI, Uvicorn
Database and auth	Supabase (PostgreSQL, Row Level Security)
AI (optional)	Google Gemini API
Voice	Browser Web Speech APIs
Testing	pytest, Vitest
Hosting	Netlify (frontend), Render (backend), Supabase
Project Structure
frontend/   React + Vite + TypeScript + Tailwind
backend/    FastAPI app (schemes, eligibility, chat) and scheme data
database/   Supabase SQL (schema, Row Level Security, isolation test)
docs/       Notes, including voice and browser support
PROJECT_STATUS.md   Detailed status notes
Run It Locally (Windows PowerShell)

Backend (terminal 1):

powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

If PowerShell blocks activation, run Set-ExecutionPolicy -Scope Process Bypass first.

Frontend (terminal 2):

powershell
cd frontend
npm install
npm run dev

Open http://localhost:5173. Vite forwards /api to the backend on port 8000.

macOS / Linux: activate the environment with source .venv/bin/activate.

Docker (optional):

powershell
docker compose up --build

Open http://localhost:8080. API docs are at http://localhost:8000/docs.

Configuration

Copy each .env.example to .env and fill only what you need. Never commit a real .env file.

Variable	File	Purpose
VITE_SUPABASE_URL	frontend/.env	Supabase project URL
VITE_SUPABASE_ANON_KEY	frontend/.env	Supabase public key (safe for browsers; Row Level Security protects the data)
VITE_API_URL	frontend/.env	Backend address; leave empty locally
GEMINI_API_KEY	backend/.env	Optional; used only by the backend
GEMINI_MODEL	backend/.env	Optional model name
CORS_ORIGINS	host settings	Frontend address allowed to call the backend

VITE_ values are built into the site when it is built, so a change needs a rebuild and redeploy.

Supabase setup
Create a project at supabase.com.
In the SQL Editor, run the contents of database/schema.sql.
Put the project URL and public key in frontend/.env.
Under Authentication → Providers → Email, choose whether email confirmation is required.
Optional: run database/rls_isolation_test.sql to check that users cannot read each other's data.
Tests
powershell
cd backend ; python -m pytest -q     # backend tests (no network; Gemini is mocked)
cd frontend ; npm test               # frontend tests
cd frontend ; npm run build          # type-check and production build
Deployment
Backend (Render): root directory backend, build command pip install -r requirements.txt, start command uvicorn app.main:app --host 0.0.0.0 --port $PORT. Set CORS_ORIGINS to the frontend address.
Frontend (Netlify): base directory frontend, build command npm run build, publish directory frontend/dist. Set the three VITE_ variables and keep the site public.
Supabase: add the live frontend address under Authentication → URL Configuration.
The site must be served over HTTPS, otherwise the microphone will not work (localhost is the only exception).
Security Notes
Real keys live only in untracked .env files and in the hosting dashboards.
Only the public Supabase key is used in the frontend. A service-role key must never be placed in the frontend or committed.
Row Level Security keeps each user's saved schemes and profile private.
Before the public demo I plan to turn email confirmation back on.
Future Improvements

Data quality

Verify every scheme against its official portal and show a "last verified" date.
Cover many more central and state schemes, with category filters (education, agriculture, health, women, senior citizens).

Language and accessibility

Add Hindi and other regional languages.
Improve voice handling for different accents and noisy environments.
Support screen readers and larger text for low-vision users.

Smarter answers

Enable Gemini with proper rate limiting and keep answers grounded in the verified scheme data.
Improve the eligibility engine with more rules and clearer explanations of why someone does or does not qualify.
Personalised recommendations from the saved profile.

Reach

Progressive Web App with offline access to saved schemes.
WhatsApp or phone (IVR) access for people without smartphones.

Engineering

CI pipeline on GitHub Actions to run tests and the build on every push.
End-to-end tests for the main voice-to-answer flow.
Move scheme data from a JSON file to the database with an admin screen.
Monitoring and error logging on the backend.
What I Learned
Building and connecting a full-stack app: a React frontend, a FastAPI backend and a Supabase database.
How Vite bakes environment variables into the build, and why a deployed site shows a "not set up" message when the build has no keys.
Configuring CORS between a frontend host and a backend host.
Designing Supabase tables with Row Level Security so users only see their own data.
Handling secrets safely: keeping real keys out of Git, using .env.example files with empty values, and responding when GitHub push protection blocks a commit.
Deploying a free-tier stack on Netlify and Render and debugging it with logs and simple checks.
Writing an honest README: stating what works, what does not, and what is still unverified.
Author

A. Mohamed Musthafa GitHub: MohamedMusthafa07 LinkedIn: mohamedmusthafa07

Disclaimer

LURA is an educational hackathon prototype. It is not affiliated with any government body, and the information it shows may be incomplete or out of date. Please confirm every detail on the official scheme website before you apply.