"""Rule-based eligibility engine. Results come only from the scheme's structured rules,
never from an AI model."""
from typing import Any, Optional

RESULT_ELIGIBLE = "likely_eligible"
RESULT_NOT_ELIGIBLE = "likely_not_eligible"
RESULT_UNKNOWN = "insufficient_information"


def _norm(v: Any) -> Any:
    return v.strip().lower() if isinstance(v, str) else v


def _check(op: str, actual: Any, expected: Any) -> bool:
    if op == "eq":
        return _norm(actual) == _norm(expected)
    if op == "in":
        return _norm(actual) in [_norm(e) for e in expected]
    if op == "gte":
        return actual >= expected
    if op == "lte":
        return actual <= expected
    if op == "between":
        return expected[0] <= actual <= expected[1]
    raise ValueError(f"Unknown rule operator: {op}")


def evaluate(scheme: dict[str, Any], profile: dict[str, Optional[Any]]) -> dict[str, Any]:
    checks = []
    for rule in scheme.get("rules", []):
        actual = profile.get(rule["field"])
        if actual is None or actual == "":
            status = "unknown"
        else:
            status = "met" if _check(rule["op"], actual, rule["value"]) else "not_met"
        checks.append({
            "field": rule["field"],
            "op": rule["op"],
            "expected": rule["value"],
            "actual": actual,
            "label": rule["label"],
            "status": status,
        })

    if any(c["status"] == "not_met" for c in checks):
        result = RESULT_NOT_ELIGIBLE
    elif not checks or any(c["status"] == "unknown" for c in checks):
        result = RESULT_UNKNOWN
    else:
        result = RESULT_ELIGIBLE

    return {
        "scheme_id": scheme["id"],
        "scheme_name": scheme["name"],
        "result": result,
        "checks": checks,
        "manual_checks": scheme.get("manual_checks", []),
        "has_rules": bool(checks),
    }
