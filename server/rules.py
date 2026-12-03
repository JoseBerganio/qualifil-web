"""Deterministic eligibility rule evaluator shared by the API and simulator.

Operators: ==, !=, <, <=, >, >=, IN, EXISTS
Every rule resolves to MET, UNMET or UNKNOWN. UNKNOWN is returned when the
resident profile does not carry the field required by the rule, never silently
treated as MET.
"""

from __future__ import annotations

from datetime import date, datetime
from typing import Any, Dict, Iterable, List, Optional

KNOWN_FIELDS = {
    "age",
    "sex",
    "civil_status",
    "household_size",
    "monthly_income",
    "occupation",
    "residency_status",
    "barangay_id",
    "city",
}

FIELD_LABELS = {
    "age": "Age",
    "sex": "Sex",
    "civil_status": "Civil status",
    "household_size": "Household size",
    "monthly_income": "Monthly income",
    "occupation": "Occupation",
    "residency_status": "Residency status",
    "barangay_id": "Barangay",
    "city": "City / Municipality",
}

OPERATOR_LABELS = {
    "==": "equals",
    "!=": "is not",
    "<": "is less than",
    "<=": "is at most",
    ">": "is greater than",
    ">=": "is at least",
    "IN": "is one of",
    "EXISTS": "is provided",
}


def compute_age(birthdate: Optional[str]) -> Optional[int]:
    if not birthdate:
        return None
    try:
        born = datetime.strptime(birthdate[:10], "%Y-%m-%d").date()
    except ValueError:
        return None
    today = date.today()
    return today.year - born.year - ((today.month, today.day) < (born.month, born.day))


def resident_profile(resident: Dict[str, Any]) -> Dict[str, Any]:
    """Flatten a resident row into the values rule fields resolve against."""
    profile = dict(resident)
    profile["age"] = compute_age(resident.get("birthdate"))
    return profile


def _coerce_number(value: Any) -> Optional[float]:
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    try:
        return float(str(value).replace(",", "").strip())
    except (TypeError, ValueError):
        return None


def _compare(actual: Any, operator: str, expected: Any) -> str:
    if operator == "EXISTS":
        provided = actual is not None and str(actual).strip() != ""
        return "MET" if provided else "UNMET"

    if actual is None or (isinstance(actual, str) and actual.strip() == ""):
        return "UNKNOWN"

    if operator == "IN":
        options = expected if isinstance(expected, (list, tuple)) else [
            part.strip() for part in str(expected).split(",")
        ]
        options = [str(option).strip().lower() for option in options if str(option).strip()]
        return "MET" if str(actual).strip().lower() in options else "UNMET"

    if operator in ("<", "<=", ">", ">="):
        left, right = _coerce_number(actual), _coerce_number(expected)
        if left is None or right is None:
            return "UNKNOWN"
        result = {
            "<": left < right,
            "<=": left <= right,
            ">": left > right,
            ">=": left >= right,
        }[operator]
        return "MET" if result else "UNMET"

    if operator == "==":
        left, right = _coerce_number(actual), _coerce_number(expected)
        if left is not None and right is not None:
            return "MET" if left == right else "UNMET"
        return "MET" if str(actual).strip().lower() == str(expected).strip().lower() else "UNMET"

    if operator == "!=":
        left, right = _coerce_number(actual), _coerce_number(expected)
        if left is not None and right is not None:
            return "MET" if left != right else "UNMET"
        return "MET" if str(actual).strip().lower() != str(expected).strip().lower() else "UNMET"

    return "UNKNOWN"


def evaluate_rules(
    rules: Iterable[Dict[str, Any]], profile: Dict[str, Any]
) -> List[Dict[str, Any]]:
    """Return a per-rule verdict list plus the aggregate summary."""
    results: List[Dict[str, Any]] = []
    for rule in rules:
        field = rule.get("field", "")
        operator = rule.get("operator", "==")
        expected = rule.get("value")
        actual = profile.get(field)
        verdict = _compare(actual, operator, expected)
        results.append(
            {
                "id": rule.get("id"),
                "field": field,
                "operator": operator,
                "value": expected,
                "label": rule.get("label") or FIELD_LABELS.get(field, field),
                "actual": actual,
                "status": verdict,
            }
        )
    return results


def summarize(results: Iterable[Dict[str, Any]]) -> Dict[str, Any]:
    results = list(results)
    met = sum(1 for item in results if item["status"] == "MET")
    unmet = sum(1 for item in results if item["status"] == "UNMET")
    unknown = sum(1 for item in results if item["status"] == "UNKNOWN")
    total = len(results)
    if total and met == total:
        overall = "ELIGIBLE"
    elif unmet:
        overall = "INELIGIBLE"
    elif unknown:
        overall = "NEEDS_INFO"
    else:
        overall = "ELIGIBLE"
    return {
        "met": met,
        "unmet": unmet,
        "unknown": unknown,
        "total": total,
        "overall": overall,
        "label": f"{met}/{total} rules met",
    }


def describe_rule(field: str, operator: str, value: Any) -> str:
    label = FIELD_LABELS.get(field, field.replace("_", " ").title())
    verb = OPERATOR_LABELS.get(operator, operator)
    if operator == "EXISTS":
        return f"{label} {verb}"
    return f"{label} {verb} {value}"
