"""Load data/schemes.json into the Supabase `schemes` table (server-side, service role key).

Usage (from the backend folder, venv active):
    python scripts/seed_supabase.py --dry-run     # validate only, no network
    python scripts/seed_supabase.py               # upsert into Supabase
"""
import argparse
import json
import os
import sys
from pathlib import Path

import httpx
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    data = json.loads((ROOT / "data" / "schemes.json").read_text(encoding="utf-8"))
    rows = []
    for s in data["schemes"]:
        rows.append({
            "id": s["id"], "name": s["name"], "description": s["description"],
            "category": s["category"], "level": s["level"], "state": s["state"],
            "eligibility": s["eligibility"], "benefits": s["benefits"], "documents": s["documents"],
            "how_to_apply": s["how_to_apply"], "official_url": s["official_url"], "source": s["source"],
            "last_verified": s["last_verified"], "verification_status": s["verification_status"],
            "keywords": s["keywords"], "rules": s["rules"], "manual_checks": s["manual_checks"],
        })
    print(f"Prepared {len(rows)} schemes.")
    if args.dry_run:
        print("Dry run: nothing sent.")
        return 0

    url = os.getenv("SUPABASE_URL", "").rstrip("/")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    if not url or not key:
        print("ERROR: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env", file=sys.stderr)
        return 1
    resp = httpx.post(
        f"{url}/rest/v1/schemes?on_conflict=id",
        headers={"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json",
                 "Prefer": "resolution=merge-duplicates,return=minimal"},
        json=rows, timeout=30,
    )
    if resp.status_code >= 300:
        print(f"ERROR {resp.status_code}: {resp.text}", file=sys.stderr)
        return 1
    print("Seeded schemes table successfully.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
