import json
import re
import unicodedata
from functools import lru_cache
from typing import Any, Optional

from .config import DATA_FILE


@lru_cache(maxsize=1)
def _load() -> dict[str, Any]:
    with open(DATA_FILE, encoding="utf-8") as f:
        return json.load(f)


def dataset_note() -> str:
    return _load().get("dataset_note", "")


def all_schemes() -> list[dict[str, Any]]:
    return _load()["schemes"]


def get_scheme(scheme_id: str) -> Optional[dict[str, Any]]:
    for s in all_schemes():
        if s["id"] == scheme_id:
            return s
    return None


def _haystack(s: dict[str, Any]) -> str:
    parts = [
        s["name"], s["description"], s["category"], s["level"], s.get("state") or "",
        " ".join(s.get("keywords", [])), " ".join(s.get("benefits", [])),
        " ".join(s.get("eligibility", [])),
    ]
    return " ".join(parts).lower()


def search_schemes(
    q: str = "", category: str = "", level: str = "", state: str = ""
) -> list[dict[str, Any]]:
    results = all_schemes()
    if category:
        results = [s for s in results if s["category"].lower() == category.lower()]
    if level:
        results = [s for s in results if s["level"].lower() == level.lower()]
    if state:
        results = [s for s in results if (s.get("state") or "").lower() == state.lower()]
    text = q.lower()
    extra: list[str] = []
    # Tamil search words are mapped to the English keywords used in the dataset.
    for ta_word, en_word in TAMIL_SYNONYMS.items():
        if ta_word in text:
            text = text.replace(ta_word, " ")
            extra.extend(en_word.split())
    # Keep Tamil letters and their vowel signs together when splitting into words.
    raw = [t for t in re.split(r"[^\w\u0B80-\u0BFF]+", text) if t]
    # Drop leftover suffix marks (e.g. a lone vowel sign after a replaced stem).
    raw = [t for t in raw if not all(unicodedata.category(c).startswith("M") for c in t)]
    terms = raw + extra
    if terms:
        results = [s for s in results if all(t in _haystack(s) for t in terms)]
    return results


# Tamil words commonly used in questions mapped to the English keywords in the dataset.
TAMIL_SYNONYMS = {
    "விவசாய": "farmer", "உழவர்": "farmer", "பயிர்": "crop", "காப்பீடு": "insurance",
    "மாணவ": "student", "கல்வி": "education", "உதவித்தொகை": "scholarship", "கல்லூரி": "college",
    "பெண்": "women", "மகளிர்": "women", "சுகாதார": "health", "மருத்துவ": "health",
    "மருத்துவமனை": "hospital", "வேலை": "job", "திறன்": "skill", "பயிற்சி": "training",
    "வீடு": "house", "ஓய்வூதிய": "pension", "கடன்": "loan", "தொழில்": "business",
    "எரிவாயு": "lpg", "தமிழ்நாடு": "tamil nadu", "முதியோர்": "senior",
}

STOPWORDS = {
    "the", "a", "an", "is", "are", "for", "to", "of", "and", "in", "me", "my", "i", "what",
    "which", "how", "can", "do", "does", "any", "about", "scheme", "schemes", "government",
    "apply", "tell", "there", "get", "with", "on", "am", "be",
}


def _query_terms(message: str) -> list[str]:
    text = message.lower()
    extra = [en for ta, en in TAMIL_SYNONYMS.items() if ta in message]
    words = [w for w in re.split(r"\W+", text) if len(w) > 1 and w not in STOPWORDS]
    # Very small stemmer: "farmers" -> "farmer", "loans" -> "loan".
    words = [w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w for w in words]
    for e in extra:
        words.extend(e.split())
    return words


def retrieve_for_chat(message: str, limit: int = 4) -> list[dict[str, Any]]:
    """Return the schemes that best match the question (keyword scoring). Empty if none match."""
    terms = _query_terms(message)
    scored: list[tuple[int, dict[str, Any]]] = []
    for s in all_schemes():
        hay = _haystack(s)
        name = s["name"].lower()
        score = 0
        for t in terms:
            if t in name:
                score += 3
            elif t in hay:
                score += 1
        if score:
            scored.append((score, s))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [s for _, s in scored[:limit]]
