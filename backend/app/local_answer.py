"""Answers built directly from the verified scheme dataset. Used when Gemini is not
configured or fails, so the main discovery flow works without any API key."""
from typing import Any


def _brief(items: list[str], n: int = 1) -> str:
    return " ".join(items[:n])


def build_local_reply(matched: list[dict[str, Any]], language: str) -> str:
    ta = language == "ta"
    if not matched:
        if ta:
            return ("இந்தக் கேள்விக்குப் பொருந்தும் திட்டம் கிடைக்கவில்லை. விவசாயி, மாணவர், பெண்கள், "
                    "மருத்துவம், கடன், ஓய்வூதியம், வீடு போன்ற சொற்களைப் பயன்படுத்திக் கேளுங்கள்.")
        return ("I could not find a scheme that matches that question. Try words like farmer, student, "
                "women, health, loan, pension or housing.")

    top = matched[:2]
    parts: list[str] = []
    for s in top:
        if ta:
            block = [
                f"{s['name']}: {s['description']}",
                f"பலன்: {_brief(s['benefits'])}",
                f"தகுதி: {_brief(s['eligibility'])}",
                f"விண்ணப்பிக்கும் முறை: {_brief(s['how_to_apply'], 2)}",
            ]
        else:
            block = [
                f"{s['name']}: {s['description']}",
                f"Benefit: {_brief(s['benefits'])}",
                f"Who can apply: {_brief(s['eligibility'])}",
                f"How to apply: {_brief(s['how_to_apply'], 2)}",
            ]
        parts.append("\n".join(block))

    if ta:
        closing = ("இந்தத் தகவல் இன்னும் சரிபார்க்கப்படவில்லை. உங்களுக்குத் தகுதி உள்ளதா எனத் திட்டப் பக்கத்தில் உள்ள "
                   "தகுதிச் சரிபார்ப்பைப் பயன்படுத்துங்கள்; அதிகாரப்பூர்வ இணையதளத்திலும் உறுதிசெய்யுங்கள்.")
    else:
        closing = ("This information is not yet verified. Use the Eligibility Checker on the scheme page to see "
                   "if you qualify, and confirm on the official website.")
    return "\n\n".join(parts) + "\n\n" + closing
