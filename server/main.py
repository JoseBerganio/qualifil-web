"""Qualifil Web — Simple Local Backend (FastAPI + SQLite).

Every state transition executes here so the Barangay and LGU portals always
read and mutate one shared database. Role and tenancy are resolved from the
bearer token, never from client-supplied query parameters.
"""

from __future__ import annotations

import csv
import io
import json
import uuid
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from fastapi import Body, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse
from pydantic import BaseModel, Field

from database import get_db, init_db
from rules import compute_age, evaluate_rules, resident_profile, summarize
from seed import seed

app = FastAPI(title="Qualifil Web API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

TOKEN_PREFIX = "Bearer tok_"


# --------------------------------------------------------------------------
# Helpers
# --------------------------------------------------------------------------

def now_iso() -> str:
    return datetime.now().replace(microsecond=0).isoformat()


def new_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10]}"


def rowdict(row: Any) -> Dict[str, Any]:
    return dict(row) if row is not None else {}


def resolve_scope(conn, role: str, barangay_id: Optional[str], lgu_id: Optional[str]):
    """Resolve the tenancy columns for a staff account.

    A barangay official always inherits the parent LGU of their barangay so
    program lists stay scoped correctly, even for freshly approved sign-ups.
    """
    if role == "ADMIN":
        return None, None
    default_lgu = conn.execute("SELECT id FROM lgus ORDER BY created_at LIMIT 1").fetchone()
    default_lgu_id = default_lgu["id"] if default_lgu else lgu_id
    if role == "BARANGAY":
        if barangay_id:
            parent = conn.execute("SELECT lgu_id FROM barangays WHERE id = ?", (barangay_id,)).fetchone()
            if parent and parent["lgu_id"]:
                return barangay_id, parent["lgu_id"]
        return barangay_id, lgu_id or default_lgu_id
    return None, lgu_id or default_lgu_id


def audit(
    conn,
    actor: Dict[str, Any],
    action: str,
    entity_type: str,
    entity_id: str,
    previous: Optional[str],
    new: Optional[str],
    remark: Optional[str] = None,
) -> None:
    conn.execute(
        """INSERT INTO audit_logs
           (id, actor_name, role, action, entity_type, entity_id, previous_state, new_state, remark, created_at)
           VALUES (?,?,?,?,?,?,?,?,?,?)""",
        (
            new_id("aud"), actor["full_name"], actor["role"], action, entity_type,
            entity_id, previous, new, remark, now_iso(),
        ),
    )


def auth_user(authorization: str = Header(default="")) -> Dict[str, Any]:
    if not authorization.startswith(TOKEN_PREFIX):
        raise HTTPException(status_code=401, detail={"code": "UNAUTHENTICATED", "message": "Missing or invalid session token."})
    staff_id = authorization[len(TOKEN_PREFIX):]
    with get_db() as conn:
        row = conn.execute(
            """SELECT s.*, b.name AS barangay_name, l.name AS lgu_name, l.short_name AS lgu_short_name
               FROM staff_users s
               LEFT JOIN barangays b ON b.id = s.barangay_id
               LEFT JOIN lgus l ON l.id = s.lgu_id
               WHERE s.id = ? AND s.is_active = 1""",
            (staff_id,),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail={"code": "UNAUTHENTICATED", "message": "Session is no longer valid."})
    return rowdict(row)


def require_role(user: Dict[str, Any], role: str) -> None:
    if user["role"] != role:
        raise HTTPException(
            status_code=403,
            detail={"code": "ROLE_FORBIDDEN", "message": f"This action requires the {role} role."},
        )


def scope_barangay(user: Dict[str, Any], barangay_id: str) -> None:
    if user["role"] == "BARANGAY" and user["barangay_id"] != barangay_id:
        raise HTTPException(status_code=403, detail={"code": "OUT_OF_SCOPE", "message": "This record belongs to another barangay."})


def staff_public(row: Dict[str, Any]) -> Dict[str, Any]:
    role = row["role"]
    if role == "ADMIN":
        scope_label = "System Administration"
    elif role == "BARANGAY":
        scope_label = row.get("barangay_name")
    else:
        scope_label = row.get("lgu_short_name") or row.get("lgu_name")
    return {
        "id": row["id"],
        "email": row["email"],
        "full_name": row["full_name"],
        "role": role,
        "position": row["position"],
        "barangay_id": row["barangay_id"],
        "barangay_name": row.get("barangay_name"),
        "lgu_id": row["lgu_id"],
        "lgu_name": row.get("lgu_name"),
        "lgu_short_name": row.get("lgu_short_name"),
        "scope_label": scope_label,
    }


def resident_dict(row: Any, duplicate: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    data = rowdict(row)
    data["full_name"] = " ".join(
        part for part in [data.get("first_name"), data.get("middle_name"), data.get("last_name")] if part
    )
    data["age"] = compute_age(data.get("birthdate"))
    if duplicate is not None:
        data["duplicate_flag"] = duplicate
    return data


def duplicate_dict(row: Any) -> Dict[str, Any]:
    data = rowdict(row)
    data["reasons"] = json.loads(data.pop("reasons_json", "[]") or "[]")
    return data


def document_dict(row: Any) -> Dict[str, Any]:
    data = rowdict(row)
    data["ocr_fields"] = json.loads(data.pop("ocr_fields_json", "[]") or "[]")
    return data


def program_rules(conn, program_id: str) -> List[Dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM program_rules WHERE program_id = ? ORDER BY sort_order", (program_id,)
    ).fetchall()
    return [rowdict(row) for row in rows]


def program_documents(conn, program_id: str) -> List[Dict[str, Any]]:
    rows = conn.execute(
        "SELECT * FROM program_documents WHERE program_id = ? ORDER BY sort_order", (program_id,)
    ).fetchall()
    return [rowdict(row) for row in rows]


def program_dict(conn, row: Any, include_children: bool = True) -> Dict[str, Any]:
    data = rowdict(row)
    if include_children:
        data["rules"] = program_rules(conn, data["id"])
        data["documents"] = program_documents(conn, data["id"])
    stats = conn.execute(
        """SELECT COUNT(*) AS total,
                  SUM(CASE WHEN stage IN ('LGU_SELECTED','DISTRIBUTED') THEN 1 ELSE 0 END) AS selected,
                  SUM(CASE WHEN stage = 'SUBMITTED' THEN 1 ELSE 0 END) AS pending
           FROM applications WHERE program_id = ?""",
        (data["id"],),
    ).fetchone()
    data["stats"] = {
        "total_applications": stats["total"] or 0,
        "selected": stats["selected"] or 0,
        "pending": stats["pending"] or 0,
    }
    return data


def application_dict(conn, row: Any) -> Dict[str, Any]:
    data = rowdict(row)
    program = conn.execute("SELECT * FROM programs WHERE id = ?", (data["program_id"],)).fetchone()
    resident = conn.execute("SELECT * FROM residents WHERE id = ?", (data["resident_id"],)).fetchone()
    barangay = conn.execute("SELECT * FROM barangays WHERE id = ?", (data["barangay_id"],)).fetchone()
    docs = conn.execute(
        "SELECT * FROM application_documents WHERE application_id = ? ORDER BY id", (data["id"],)
    ).fetchall()
    data["snapshot"] = json.loads(data.pop("snapshot_json", "{}") or "{}")
    data["program"] = rowdict(program)
    data["resident"] = resident_dict(resident)
    data["barangay_name"] = barangay["name"] if barangay else ""
    data["documents"] = [document_dict(doc) for doc in docs]
    data["document_counts"] = {
        "total": len(docs),
        "flagged": sum(1 for doc in docs if doc["status"] in ("FLAGGED_FOR_REVIEW", "NEEDS_REPLACEMENT")),
        "escalated": sum(1 for doc in docs if doc["status"] == "ESCALATED"),
        "verified": sum(1 for doc in docs if doc["status"] in ("BRGY_VERIFIED", "LGU_VERIFIED", "AUTO_CONSISTENT")),
        "processing": sum(1 for doc in docs if doc["status"] == "OCR_PROCESSING"),
    }
    summary = data["snapshot"].get("summary") or {"met": 0, "total": 0, "label": "0/0 rules met"}
    data["match_summary"] = summary
    return data


def thread_dict(conn, application_id: str) -> Dict[str, Any]:
    threads = conn.execute(
        "SELECT * FROM case_threads WHERE application_id = ?", (application_id,)
    ).fetchall()
    channels: Dict[str, Any] = {}
    for thread in threads:
        messages = conn.execute(
            "SELECT * FROM case_messages WHERE thread_id = ? ORDER BY created_at", (thread["id"],)
        ).fetchall()
        channels[thread["channel"]] = {
            "id": thread["id"],
            "channel": thread["channel"],
            "messages": [rowdict(message) for message in messages],
        }
    return channels


def app_scope(user: Dict[str, Any], row: Any) -> None:
    if user["role"] == "BARANGAY" and row["barangay_id"] != user["barangay_id"]:
        raise HTTPException(status_code=403, detail={"code": "OUT_OF_SCOPE", "message": "This application belongs to another barangay."})


def next_reference(conn) -> str:
    for _ in range(50):
        candidate = f"QF-2026-{uuid.uuid4().int % 10000:04d}"
        exists = conn.execute("SELECT 1 FROM applications WHERE reference_no = ?", (candidate,)).fetchone()
        if not exists:
            return candidate
    return f"QF-2026-{uuid.uuid4().hex[:4].upper()}"


def build_snapshot(conn, program: Any, resident: Any, document_slots: List[Dict[str, Any]]) -> Dict[str, Any]:
    program_data = program_dict(conn, program, include_children=False)
    rules = program_rules(conn, program["id"])
    results = evaluate_rules(rules, resident_profile(rowdict(resident)))
    return {
        "program": {
            "id": program_data["id"],
            "title": program_data["title"],
            "category": program_data["category"],
            "aid_amount": program_data["aid_amount"],
        },
        "resident": {
            "id": resident["id"],
            "full_name": " ".join(
                part for part in [resident["first_name"], resident["middle_name"], resident["last_name"]] if part
            ),
            "barangay_id": resident["barangay_id"],
            "birthdate": resident["birthdate"],
            "sex": resident["sex"],
            "civil_status": resident["civil_status"],
            "monthly_income": resident["monthly_income"],
            "household_size": resident["household_size"],
            "occupation": resident["occupation"],
            "residency_status": resident["residency_status"],
            "address": resident["address"],
        },
        "rules": results,
        "summary": summarize(results),
        "documents": document_slots,
        "frozen_at": now_iso(),
    }


# --------------------------------------------------------------------------
# Startup
# --------------------------------------------------------------------------

@app.on_event("startup")
def startup() -> None:
    init_db()
    seed()


# --------------------------------------------------------------------------
# Auth
# --------------------------------------------------------------------------

class LoginBody(BaseModel):
    email: str
    password: str


class SignupBody(BaseModel):
    full_name: str
    email: str
    password: str
    role: str
    position: Optional[str] = None
    note: Optional[str] = None


@app.post("/api/v1/auth/login")
def login(body: LoginBody) -> Dict[str, Any]:
    with get_db() as conn:
        row = conn.execute(
            """SELECT s.*, b.name AS barangay_name, l.name AS lgu_name, l.short_name AS lgu_short_name
               FROM staff_users s
               LEFT JOIN barangays b ON b.id = s.barangay_id
               LEFT JOIN lgus l ON l.id = s.lgu_id
               WHERE lower(s.email) = lower(?)""",
            (body.email.strip(),),
        ).fetchone()
        if row and row["password"] == body.password and row["is_active"] != 1:
            raise HTTPException(status_code=403, detail={"code": "ACCOUNT_DISABLED", "message": "This account has been deactivated. Contact the system administrator."})
        if not row or row["password"] != body.password:
            pending = conn.execute(
                "SELECT * FROM staff_requests WHERE lower(email) = lower(?) AND status = 'PENDING' ORDER BY created_at DESC LIMIT 1",
                (body.email.strip(),),
            ).fetchone()
            if pending and pending["password"] == body.password:
                raise HTTPException(status_code=403, detail={"code": "PENDING_APPROVAL", "message": "Your access request is still waiting for administrator approval."})
            raise HTTPException(status_code=401, detail={"code": "INVALID_CREDENTIALS", "message": "Email or password is incorrect."})
        user = staff_public(rowdict(row))
    return {"token": f"tok_{user['id']}", "user": user}


@app.post("/api/v1/auth/signup")
def signup(body: SignupBody) -> Dict[str, Any]:
    full_name = body.full_name.strip()
    email = body.email.strip().lower()
    role = body.role.strip().upper()
    if not full_name or not email or len(body.password) < 8:
        raise HTTPException(status_code=400, detail={"code": "INVALID_SIGNUP", "message": "Provide your full name, email, and a password with at least 8 characters."})
    if role not in ("BARANGAY", "LGU"):
        raise HTTPException(status_code=400, detail={"code": "INVALID_ROLE", "message": "Choose either Barangay official or LGU personnel."})
    with get_db() as conn:
        enabled = conn.execute("SELECT value FROM app_settings WHERE key = 'signup_enabled'").fetchone()
        if enabled and enabled["value"] != "1":
            raise HTTPException(status_code=403, detail={"code": "SIGNUP_DISABLED", "message": "Sign-ups are temporarily closed. Contact the CSWDO administrator."})
        existing = conn.execute("SELECT 1 FROM staff_users WHERE lower(email) = lower(?)", (email,)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail={"code": "EMAIL_EXISTS", "message": "An account with this email already exists. Try signing in instead."})
        pending = conn.execute(
            "SELECT 1 FROM staff_requests WHERE lower(email) = lower(?) AND status = 'PENDING'", (email,)
        ).fetchone()
        if pending:
            raise HTTPException(status_code=409, detail={"code": "REQUEST_PENDING", "message": "You already have a pending access request. Please wait for administrator approval."})
        request_id = new_id("req")
        ts = now_iso()
        position = (body.position or "").strip() or (
            "Barangay Official" if role == "BARANGAY" else "CSWDO Personnel"
        )
        barangay_id, lgu_id = resolve_scope(
            conn, role, "brgy-hawaiian" if role == "BARANGAY" else None, "lgu-cswdo-silay"
        )
        conn.execute(
            """INSERT INTO staff_requests
               (id, full_name, email, password, requested_role, position, barangay_id, lgu_id,
                note, status, created_at)
               VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
            (
                request_id, full_name, email, body.password, role, position,
                barangay_id, lgu_id, (body.note or "").strip() or None, "PENDING", ts,
            ),
        )
        row = conn.execute("SELECT * FROM staff_requests WHERE id = ?", (request_id,)).fetchone()
    data = rowdict(row)
    data.pop("password", None)
    return {"request": data, "message": "Access request submitted. The system administrator will review it shortly."}


@app.get("/api/v1/auth/me")
def me(authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    return {"user": staff_public(user)}


@app.post("/api/v1/auth/switch-role")
def switch_role(body: Dict[str, Any] = Body(...), authorization: str = Header(default="")) -> Dict[str, Any]:
    auth_user(authorization)  # require an existing session
    target_id = body.get("user_id") or body.get("staff_id")
    with get_db() as conn:
        row = conn.execute(
            """SELECT s.*, b.name AS barangay_name, l.name AS lgu_name, l.short_name AS lgu_short_name
               FROM staff_users s
               LEFT JOIN barangays b ON b.id = s.barangay_id
               LEFT JOIN lgus l ON l.id = s.lgu_id
               WHERE s.id = ? AND s.is_active = 1""",
            (target_id,),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail={"code": "STAFF_NOT_FOUND", "message": "Demo account not found."})
    user = staff_public(rowdict(row))
    return {"token": f"tok_{user['id']}", "user": user}


@app.get("/api/v1/staff/accounts")
def staff_accounts(authorization: str = Header(default="")) -> Dict[str, Any]:
    auth_user(authorization)
    with get_db() as conn:
        rows = conn.execute(
            """SELECT s.*, b.name AS barangay_name, l.name AS lgu_name, l.short_name AS lgu_short_name
               FROM staff_users s
               LEFT JOIN barangays b ON b.id = s.barangay_id
               LEFT JOIN lgus l ON l.id = s.lgu_id
               WHERE s.is_active = 1 ORDER BY CASE s.role WHEN 'ADMIN' THEN 0 WHEN 'BARANGAY' THEN 1 ELSE 2 END, s.full_name"""
        ).fetchall()
    return {"accounts": [staff_public(rowdict(row)) for row in rows]}


# --------------------------------------------------------------------------
# Administrator console — technical provisioning only
# --------------------------------------------------------------------------

ROLE_ORDER = {"ADMIN": 0, "BARANGAY": 1, "LGU": 2}


def staff_admin_dict(row: Any) -> Dict[str, Any]:
    data = staff_public(rowdict(row))
    data["is_active"] = bool(row["is_active"])
    data["created_at"] = row["created_at"]
    return data


def request_admin_dict(row: Any) -> Dict[str, Any]:
    data = rowdict(row)
    data.pop("password", None)
    data["barangay_name"] = row["barangay_name"] if "barangay_name" in row.keys() else None
    data["lgu_name"] = row["lgu_name"] if "lgu_name" in row.keys() else None
    return data


@app.get("/api/v1/admin/personnel")
def admin_personnel(authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "ADMIN")
    with get_db() as conn:
        rows = conn.execute(
            """SELECT s.*, b.name AS barangay_name, l.name AS lgu_name, l.short_name AS lgu_short_name
               FROM staff_users s
               LEFT JOIN barangays b ON b.id = s.barangay_id
               LEFT JOIN lgus l ON l.id = s.lgu_id
               ORDER BY s.is_active DESC, s.full_name"""
        ).fetchall()
        requests = conn.execute(
            """SELECT r.*, b.name AS barangay_name, l.name AS lgu_name, l.short_name AS lgu_short_name
               FROM staff_requests r
               LEFT JOIN barangays b ON b.id = r.barangay_id
               LEFT JOIN lgus l ON l.id = r.lgu_id
               ORDER BY CASE r.status WHEN 'PENDING' THEN 0 ELSE 1 END, r.created_at DESC"""
        ).fetchall()
    personnel = [staff_admin_dict(row) for row in rows]
    personnel.sort(key=lambda item: (ROLE_ORDER.get(item["role"], 9), item["full_name"]))
    return {
        "personnel": personnel,
        "requests": [request_admin_dict(row) for row in requests],
        "counts": {
            "admin": sum(1 for item in personnel if item["role"] == "ADMIN"),
            "barangay": sum(1 for item in personnel if item["role"] == "BARANGAY"),
            "lgu": sum(1 for item in personnel if item["role"] == "LGU"),
            "inactive": sum(1 for item in personnel if not item["is_active"]),
            "pending_requests": sum(1 for item in requests if item["status"] == "PENDING"),
        },
    }


@app.post("/api/v1/admin/personnel/{staff_id}/status")
def admin_staff_status(staff_id: str, body: Dict[str, Any] = Body(...), authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "ADMIN")
    if staff_id == user["id"]:
        raise HTTPException(status_code=409, detail={"code": "SELF_LOCKOUT", "message": "You cannot deactivate your own administrator account."})
    is_active = 1 if body.get("is_active") else 0
    with get_db() as conn:
        row = conn.execute("SELECT * FROM staff_users WHERE id = ?", (staff_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Staff account not found."})
        if row["role"] == "ADMIN" and not is_active:
            remaining = conn.execute("SELECT COUNT(*) AS c FROM staff_users WHERE role = 'ADMIN' AND is_active = 1 AND id != ?", (staff_id,)).fetchone()["c"]
            if remaining == 0:
                raise HTTPException(status_code=409, detail={"code": "LAST_ADMIN", "message": "At least one active administrator account must remain."})
        conn.execute("UPDATE staff_users SET is_active = ? WHERE id = ?", (is_active, staff_id))
        audit(conn, user, "STAFF_ACCOUNT_ACTIVATED" if is_active else "STAFF_ACCOUNT_DEACTIVATED", "STAFF", staff_id, "ACTIVE" if row["is_active"] else "INACTIVE", "ACTIVE" if is_active else "INACTIVE", None)
        updated = conn.execute(
            """SELECT s.*, b.name AS barangay_name, l.name AS lgu_name, l.short_name AS lgu_short_name
               FROM staff_users s LEFT JOIN barangays b ON b.id = s.barangay_id
               LEFT JOIN lgus l ON l.id = s.lgu_id WHERE s.id = ?""",
            (staff_id,),
        ).fetchone()
    return {"staff": staff_admin_dict(updated)}


@app.post("/api/v1/admin/requests/{request_id}/approve")
def admin_approve_request(request_id: str, body: Dict[str, Any] = Body(default={}), authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "ADMIN")
    with get_db() as conn:
        request = conn.execute("SELECT * FROM staff_requests WHERE id = ?", (request_id,)).fetchone()
        if not request:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Access request not found."})
        if request["status"] != "PENDING":
            raise HTTPException(status_code=409, detail={"code": "ALREADY_REVIEWED", "message": "This request has already been reviewed."})
        if conn.execute("SELECT 1 FROM staff_users WHERE lower(email) = lower(?)", (request["email"],)).fetchone():
            raise HTTPException(status_code=409, detail={"code": "EMAIL_EXISTS", "message": "An account with this email already exists."})
        staff_id = new_id("staff")
        ts = now_iso()
        barangay_id, lgu_id = resolve_scope(
            conn, request["requested_role"], request["barangay_id"], request["lgu_id"]
        )
        conn.execute(
            """INSERT INTO staff_users
               (id, email, password, full_name, role, barangay_id, lgu_id, position, is_active, created_at)
               VALUES (?,?,?,?,?,?,?,?,1,?)""",
            (
                staff_id, request["email"], request["password"], request["full_name"],
                request["requested_role"], barangay_id, lgu_id,
                body.get("position") or request["position"], ts,
            ),
        )
        conn.execute(
            "UPDATE staff_requests SET status = 'APPROVED', reviewed_at = ?, reviewed_by = ?, review_remark = ? WHERE id = ?",
            (ts, user["full_name"], (body.get("remark") or "").strip() or None, request_id),
        )
        audit(conn, user, "STAFF_REQUEST_APPROVED", "STAFF_REQUEST", request_id, "PENDING", "APPROVED", f"Provisioned {request['email']}.")
        created = conn.execute(
            """SELECT s.*, b.name AS barangay_name, l.name AS lgu_name, l.short_name AS lgu_short_name
               FROM staff_users s LEFT JOIN barangays b ON b.id = s.barangay_id
               LEFT JOIN lgus l ON l.id = s.lgu_id WHERE s.id = ?""",
            (staff_id,),
        ).fetchone()
    return {"staff": staff_admin_dict(created)}


@app.post("/api/v1/admin/requests/{request_id}/reject")
def admin_reject_request(request_id: str, body: Dict[str, Any] = Body(default={}), authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "ADMIN")
    with get_db() as conn:
        request = conn.execute("SELECT * FROM staff_requests WHERE id = ?", (request_id,)).fetchone()
        if not request:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Access request not found."})
        if request["status"] != "PENDING":
            raise HTTPException(status_code=409, detail={"code": "ALREADY_REVIEWED", "message": "This request has already been reviewed."})
        remark = (body.get("remark") or "").strip() or "Request declined by the system administrator."
        conn.execute(
            "UPDATE staff_requests SET status = 'REJECTED', reviewed_at = ?, reviewed_by = ?, review_remark = ? WHERE id = ?",
            (now_iso(), user["full_name"], remark, request_id),
        )
        audit(conn, user, "STAFF_REQUEST_REJECTED", "STAFF_REQUEST", request_id, "PENDING", "REJECTED", remark)
    return {"ok": True, "status": "REJECTED"}


SETTING_KEYS = (
    "portal_name",
    "support_email",
    "signup_enabled",
    "maintenance_mode",
    "audit_retention_days",
    "barangay_hall",
    "lgu_office",
    "data_privacy_officer",
)


@app.get("/api/v1/admin/settings")
def admin_settings(authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "ADMIN")
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM app_settings ORDER BY key").fetchall()
    return {"settings": {row["key"]: row["value"] for row in rows}}


@app.put("/api/v1/admin/settings")
def admin_update_settings(body: Dict[str, Any] = Body(...), authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "ADMIN")
    with get_db() as conn:
        updated = {}
        for key, value in body.items():
            if key not in SETTING_KEYS:
                continue
            conn.execute(
                """INSERT INTO app_settings (key, value, updated_at, updated_by) VALUES (?,?,?,?)
                   ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at,
                   updated_by = excluded.updated_by""",
                (key, str(value), now_iso(), user["full_name"]),
            )
            updated[key] = str(value)
        audit(conn, user, "SYSTEM_SETTINGS_UPDATED", "SETTINGS", "app_settings", None, "UPDATED", f"Updated {len(updated)} setting(s).")
        rows = conn.execute("SELECT * FROM app_settings ORDER BY key").fetchall()
    return {"settings": {row["key"]: row["value"] for row in rows}}


# --------------------------------------------------------------------------
# Dashboard
# --------------------------------------------------------------------------

@app.get("/api/v1/dashboard/summary")
def dashboard_summary(authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    with get_db() as conn:
        if user["role"] == "BARANGAY":
            barangay_id = user["barangay_id"]
            residents = conn.execute(
                """SELECT residency_status, COUNT(*) AS c FROM residents
                   WHERE barangay_id = ? GROUP BY residency_status""",
                (barangay_id,),
            ).fetchall()
            resident_counts = {row["residency_status"]: row["c"] for row in residents}
            apps = conn.execute(
                """SELECT stage, COUNT(*) AS c FROM applications
                   WHERE barangay_id = ? GROUP BY stage""",
                (barangay_id,),
            ).fetchall()
            stage_counts = {row["stage"]: row["c"] for row in apps}
            flagged = conn.execute(
                """SELECT COUNT(*) AS c FROM application_documents d
                   JOIN applications a ON a.id = d.application_id
                   WHERE a.barangay_id = ? AND d.status IN ('FLAGGED_FOR_REVIEW','NEEDS_REPLACEMENT')""",
                (barangay_id,),
            ).fetchone()["c"]
            escalations = conn.execute(
                """SELECT COUNT(*) AS c FROM applications
                   WHERE barangay_id = ? AND (stage = 'ESCALATED' OR barangay_review = 'ESCALATED')""",
                (barangay_id,),
            ).fetchone()["c"]
            duplicates = conn.execute(
                """SELECT COUNT(*) AS c FROM duplicate_flags f
                   JOIN residents r ON r.id = f.resident_id
                   WHERE r.barangay_id = ? AND f.status = 'OPEN'""",
                (barangay_id,),
            ).fetchone()["c"]
            closing = conn.execute(
                """SELECT id, title, deadline, category FROM programs
                   WHERE status = 'PUBLISHED' AND deadline IS NOT NULL
                   ORDER BY deadline LIMIT 4"""
            ).fetchall()
            recent = conn.execute(
                """SELECT a.*, r.first_name, r.last_name, p.title AS program_title
                   FROM applications a
                   JOIN residents r ON r.id = a.resident_id
                   JOIN programs p ON p.id = a.program_id
                   WHERE a.barangay_id = ?
                   ORDER BY a.submitted_at DESC LIMIT 5""",
                (barangay_id,),
            ).fetchall()
            return {
                "role": "BARANGAY",
                "scope": {"barangay_id": barangay_id, "barangay_name": user["barangay_name"]},
                "kpis": {
                    "pending_residency": resident_counts.get("PENDING_REVIEW", 0),
                    "needs_correction": resident_counts.get("NEEDS_CORRECTION", 0),
                    "verified_residents": resident_counts.get("VERIFIED", 0),
                    "pending_applications": stage_counts.get("SUBMITTED", 0),
                    "flagged_documents": flagged,
                    "escalated": escalations,
                    "duplicate_flags": duplicates,
                    "cleared_applications": stage_counts.get("BRGY_CLEARED", 0),
                },
                "closing_soon": [rowdict(row) for row in closing],
                "recent_applications": [
                    {
                        **rowdict(row),
                        "resident_name": f"{row['first_name']} {row['last_name']}",
                    }
                    for row in recent
                ],
            }

        if user["role"] == "ADMIN":
            staff_counts = {
                row["role"]: row["c"]
                for row in conn.execute(
                    "SELECT role, COUNT(*) AS c FROM staff_users WHERE is_active = 1 GROUP BY role"
                ).fetchall()
            }
            inactive = conn.execute("SELECT COUNT(*) AS c FROM staff_users WHERE is_active = 0").fetchone()["c"]
            pending_requests = conn.execute("SELECT COUNT(*) AS c FROM staff_requests WHERE status = 'PENDING'").fetchone()["c"]
            program_counts = {
                row["status"]: row["c"]
                for row in conn.execute("SELECT status, COUNT(*) AS c FROM programs GROUP BY status").fetchall()
            }
            total_residents = conn.execute("SELECT COUNT(*) AS c FROM residents").fetchone()["c"]
            total_applications = conn.execute("SELECT COUNT(*) AS c FROM applications").fetchone()["c"]
            distributed = conn.execute("SELECT COUNT(*) AS c FROM applications WHERE stage = 'DISTRIBUTED'").fetchone()["c"]
            recent_audit = conn.execute(
                "SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 8"
            ).fetchall()
            settings = {
                row["key"]: row["value"]
                for row in conn.execute("SELECT * FROM app_settings").fetchall()
            }
            lgu = conn.execute("SELECT * FROM lgus ORDER BY created_at LIMIT 1").fetchone()
            barangay = conn.execute("SELECT * FROM barangays ORDER BY created_at LIMIT 1").fetchone()
            return {
                "role": "ADMIN",
                "scope": {
                    "lgu_id": lgu["id"] if lgu else "lgu-cswdo-silay",
                    "lgu_name": lgu["name"] if lgu else "CSWDO Silay",
                    "lgu_short_name": lgu["short_name"] if lgu else "CSWDO Silay",
                    "barangay_name": barangay["name"] if barangay else "Brgy. Hawaiian",
                },
                "kpis": {
                    "total_staff": sum(staff_counts.values()),
                    "admin_staff": staff_counts.get("ADMIN", 0),
                    "barangay_staff": staff_counts.get("BARANGAY", 0),
                    "lgu_staff": staff_counts.get("LGU", 0),
                    "inactive_staff": inactive,
                    "pending_requests": pending_requests,
                    "published_programs": program_counts.get("PUBLISHED", 0),
                    "draft_programs": program_counts.get("DRAFT", 0),
                    "total_residents": total_residents,
                    "total_applications": total_applications,
                    "distributed": distributed,
                    "signup_enabled": int(settings.get("signup_enabled", "1") == "1"),
                    "maintenance_mode": int(settings.get("maintenance_mode", "0") == "1"),
                },
                "recent_audit": [rowdict(row) for row in recent_audit],
                "settings": settings,
            }

        lgu_id = user["lgu_id"]
        totals = conn.execute(
            """SELECT COUNT(*) AS total,
                      SUM(CASE WHEN stage = 'SUBMITTED' THEN 1 ELSE 0 END) AS submitted,
                      SUM(CASE WHEN stage = 'BRGY_CLEARED' THEN 1 ELSE 0 END) AS cleared,
                      SUM(CASE WHEN stage = 'ESCALATED' THEN 1 ELSE 0 END) AS escalated,
                      SUM(CASE WHEN stage = 'LGU_SELECTED' THEN 1 ELSE 0 END) AS selected,
                      SUM(CASE WHEN stage = 'DISTRIBUTED' THEN 1 ELSE 0 END) AS distributed
               FROM applications a JOIN programs p ON p.id = a.program_id WHERE p.lgu_id = ?""",
            (lgu_id,),
        ).fetchone()
        payout = conn.execute(
            """SELECT COALESCE(SUM(d.amount), 0) AS total FROM distributions d
               JOIN programs p ON p.id = d.program_id WHERE p.lgu_id = ?""",
            (lgu_id,),
        ).fetchone()["total"]
        programs = conn.execute(
            "SELECT status, COUNT(*) AS c FROM programs WHERE lgu_id = ? GROUP BY status", (lgu_id,)
        ).fetchall()
        program_counts = {row["status"]: row["c"] for row in programs}
        escalated_docs = conn.execute(
            """SELECT COUNT(*) AS c FROM application_documents d
               JOIN applications a ON a.id = d.application_id
               JOIN programs p ON p.id = a.program_id
               WHERE p.lgu_id = ? AND d.status = 'ESCALATED'""",
            (lgu_id,),
        ).fetchone()["c"]
        by_barangay = conn.execute(
            """SELECT b.name, COUNT(a.id) AS c FROM applications a
               JOIN barangays b ON b.id = a.barangay_id
               JOIN programs p ON p.id = a.program_id
               WHERE p.lgu_id = ? GROUP BY b.name ORDER BY c DESC""",
            (lgu_id,),
        ).fetchall()
        closing = conn.execute(
            """SELECT id, title, deadline, category, status FROM programs
               WHERE lgu_id = ? AND status = 'PUBLISHED' AND deadline IS NOT NULL
               ORDER BY deadline LIMIT 4""",
            (lgu_id,),
        ).fetchall()
        return {
            "role": "LGU",
            "scope": {"lgu_id": lgu_id, "lgu_name": user["lgu_name"]},
            "kpis": {
                "total_applications": totals["total"] or 0,
                "submitted": totals["submitted"] or 0,
                "cleared": totals["cleared"] or 0,
                "awaiting_review": (totals["submitted"] or 0) + (totals["cleared"] or 0),
                "escalated": totals["escalated"] or 0,
                "escalated_documents": escalated_docs,
                "selected": totals["selected"] or 0,
                "distributed": totals["distributed"] or 0,
                "total_payout": payout,
                "published_programs": program_counts.get("PUBLISHED", 0),
                "draft_programs": program_counts.get("DRAFT", 0),
            },
            "by_barangay": [rowdict(row) for row in by_barangay],
            "closing_soon": [rowdict(row) for row in closing],
        }


# --------------------------------------------------------------------------
# Residents
# --------------------------------------------------------------------------

@app.get("/api/v1/residents")
def list_residents(
    status: Optional[str] = None,
    q: Optional[str] = None,
    authorization: str = Header(default=""),
) -> Dict[str, Any]:
    user = auth_user(authorization)
    with get_db() as conn:
        clauses = []
        params: List[Any] = []
        if user["role"] == "BARANGAY":
            clauses.append("r.barangay_id = ?")
            params.append(user["barangay_id"])
        else:
            clauses.append("b.lgu_id = ?")
            params.append(user["lgu_id"])
        if status and status != "ALL":
            if status == "DUPLICATE_FLAGGED":
                clauses.append("EXISTS (SELECT 1 FROM duplicate_flags f WHERE f.resident_id = r.id AND f.status = 'OPEN')")
            else:
                clauses.append("r.residency_status = ?")
                params.append(status)
        if q:
            clauses.append("(lower(r.first_name || ' ' || COALESCE(r.middle_name,'') || ' ' || r.last_name) LIKE ? OR lower(r.id) LIKE ?)")
            params.extend([f"%{q.lower()}%", f"%{q.lower()}%"])
        rows = conn.execute(
            f"""SELECT r.*, b.name AS barangay_name FROM residents r
                JOIN barangays b ON b.id = r.barangay_id
                WHERE {' AND '.join(clauses)}
                ORDER BY CASE r.residency_status
                    WHEN 'PENDING_REVIEW' THEN 0 WHEN 'NEEDS_CORRECTION' THEN 1 ELSE 2 END,
                    r.submitted_at DESC""",
            params,
        ).fetchall()
        results = []
        for row in rows:
            duplicate = conn.execute(
                "SELECT * FROM duplicate_flags WHERE resident_id = ? AND status = 'OPEN' LIMIT 1", (row["id"],)
            ).fetchone()
            results.append(resident_dict(row, duplicate_dict(duplicate) if duplicate else None))
    return {"residents": results, "total": len(results)}


@app.get("/api/v1/residents/{resident_id}")
def get_resident(resident_id: str, authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    with get_db() as conn:
        row = conn.execute(
            """SELECT r.*, b.name AS barangay_name FROM residents r
               JOIN barangays b ON b.id = r.barangay_id WHERE r.id = ?""",
            (resident_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Resident not found."})
        scope_barangay(user, row["barangay_id"])
        flags = conn.execute(
            "SELECT * FROM duplicate_flags WHERE resident_id = ? ORDER BY created_at DESC", (resident_id,)
        ).fetchall()
        duplicates = []
        for flag in flags:
            item = duplicate_dict(flag)
            matched = conn.execute("SELECT * FROM residents WHERE id = ?", (flag["matched_resident_id"],)).fetchone()
            item["matched_resident"] = resident_dict(matched) if matched else None
            duplicates.append(item)
        apps = conn.execute(
            "SELECT a.*, p.title AS program_title FROM applications a JOIN programs p ON p.id = a.program_id WHERE a.resident_id = ? ORDER BY a.submitted_at DESC",
            (resident_id,),
        ).fetchall()
        documents = conn.execute(
            "SELECT * FROM application_documents WHERE application_id IN (SELECT id FROM applications WHERE resident_id = ?) ORDER BY uploaded_at DESC",
            (resident_id,),
        ).fetchall()
        return {
            "resident": resident_dict(row),
            "duplicate_flags": duplicates,
            "applications": [rowdict(app) for app in apps],
            "documents": [document_dict(doc) for doc in documents],
        }


@app.post("/api/v1/residents/{resident_id}/residency")
def residency_decision(
    resident_id: str,
    body: Dict[str, Any] = Body(...),
    authorization: str = Header(default=""),
) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "BARANGAY")
    action = (body.get("action") or "").upper()
    remark = (body.get("remark") or "").strip()
    mapping = {
        "APPROVE": "VERIFIED",
        "REQUEST_CORRECTION": "NEEDS_CORRECTION",
        "REJECT": "REJECTED",
    }
    if action not in mapping:
        raise HTTPException(status_code=400, detail={"code": "INVALID_ACTION", "message": "Unknown residency action."})
    if action in ("REQUEST_CORRECTION", "REJECT") and not remark:
        raise HTTPException(status_code=400, detail={"code": "REMARK_REQUIRED", "message": "A remark is required for this decision."})
    with get_db() as conn:
        row = conn.execute("SELECT * FROM residents WHERE id = ?", (resident_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Resident not found."})
        scope_barangay(user, row["barangay_id"])
        previous = row["residency_status"]
        conn.execute(
            "UPDATE residents SET residency_status = ?, reviewed_at = ?, review_remark = ?, updated_at = ? WHERE id = ?",
            (mapping[action], now_iso(), remark or row["review_remark"], now_iso(), resident_id),
        )
        audit(conn, user, f"RESIDENCY_{action}", "RESIDENT", resident_id, previous, mapping[action], remark or None)
        updated = conn.execute("SELECT * FROM residents WHERE id = ?", (resident_id,)).fetchone()
    return {"resident": resident_dict(updated)}


@app.post("/api/v1/residents/{resident_id}/duplicates/{flag_id}/resolve")
def resolve_duplicate(
    resident_id: str,
    flag_id: str,
    body: Dict[str, Any] = Body(...),
    authorization: str = Header(default=""),
) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "BARANGAY")
    resolution = (body.get("resolution") or "").upper()
    remark = (body.get("remark") or "").strip()
    mapping = {
        "DISTINCT": "RESOLVED_DISTINCT",
        "MERGED": "RESOLVED_MERGED",
        "REJECTED": "RESOLVED_REJECTED",
    }
    if resolution not in mapping:
        raise HTTPException(status_code=400, detail={"code": "INVALID_RESOLUTION", "message": "Unknown duplicate resolution."})
    with get_db() as conn:
        flag = conn.execute("SELECT * FROM duplicate_flags WHERE id = ? AND resident_id = ?", (flag_id, resident_id)).fetchone()
        if not flag:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Duplicate flag not found."})
        resident = conn.execute("SELECT * FROM residents WHERE id = ?", (resident_id,)).fetchone()
        scope_barangay(user, resident["barangay_id"])
        conn.execute(
            "UPDATE duplicate_flags SET status = ?, resolved_at = ?, resolved_by = ?, remark = ? WHERE id = ?",
            (mapping[resolution], now_iso(), user["full_name"], remark or None, flag_id),
        )
        if resolution == "MERGED":
            conn.execute(
                "UPDATE residents SET residency_status = 'REJECTED', review_remark = ?, reviewed_at = ?, updated_at = ? WHERE id = ?",
                ("Merged into an existing household record.", now_iso(), now_iso(), flag["matched_resident_id"]),
            )
        audit(conn, user, f"DUPLICATE_{resolution}", "DUPLICATE_FLAG", flag_id, "OPEN", mapping[resolution], remark or None)
    return {"ok": True, "status": mapping[resolution]}


# --------------------------------------------------------------------------
# Applications
# --------------------------------------------------------------------------

@app.get("/api/v1/applications")
def list_applications(
    stage: Optional[str] = None,
    review: Optional[str] = None,
    flagged: Optional[bool] = None,
    program_id: Optional[str] = None,
    q: Optional[str] = None,
    authorization: str = Header(default=""),
) -> Dict[str, Any]:
    user = auth_user(authorization)
    with get_db() as conn:
        clauses: List[str] = []
        params: List[Any] = []
        if user["role"] == "BARANGAY":
            clauses.append("a.barangay_id = ?")
            params.append(user["barangay_id"])
        else:
            clauses.append("p.lgu_id = ?")
            params.append(user["lgu_id"])
        if stage and stage != "ALL":
            clauses.append("a.stage = ?")
            params.append(stage)
        if review and review != "ALL":
            clauses.append("a.barangay_review = ?")
            params.append(review)
        if program_id:
            clauses.append("a.program_id = ?")
            params.append(program_id)
        if q:
            clauses.append("(lower(a.reference_no) LIKE ? OR lower(r.first_name || ' ' || r.last_name) LIKE ?)")
            params.extend([f"%{q.lower()}%", f"%{q.lower()}%"])
        rows = conn.execute(
            f"""SELECT a.* FROM applications a
                JOIN programs p ON p.id = a.program_id
                JOIN residents r ON r.id = a.resident_id
                WHERE {' AND '.join(clauses)}
                ORDER BY a.submitted_at DESC""",
            params,
        ).fetchall()
        results = [application_dict(conn, row) for row in rows]
        if flagged:
            results = [item for item in results if item["document_counts"]["flagged"] or item["document_counts"]["escalated"]]
    return {"applications": results, "total": len(results)}


@app.get("/api/v1/applications/{application_id}")
def get_application(application_id: str, authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    with get_db() as conn:
        row = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Application not found."})
        app_scope(user, row)
        data = application_payload(conn, row, user)
    return data


def selection_guard(conn, row: Any, user: Dict[str, Any]) -> Dict[str, Any]:
    resident = conn.execute("SELECT * FROM residents WHERE id = ?", (row["resident_id"],)).fetchone()
    docs = conn.execute(
        "SELECT * FROM application_documents WHERE application_id = ?", (row["id"],)
    ).fetchall()
    reasons: List[str] = []
    if resident["residency_status"] != "VERIFIED":
        reasons.append("Resident residency is not verified yet.")
    if row["barangay_review"] != "CLEARED":
        unresolved = [doc for doc in docs if doc["status"] == "ESCALATED"]
        if unresolved:
            reasons.append(f"{len(unresolved)} escalated document(s) still need LGU adjudication.")
        elif row["barangay_review"] == "ESCALATED":
            reasons.append("The barangay escalated this case; review the case notes first.")
        else:
            reasons.append("Barangay clearance is still pending.")
    return {
        "allowed": len(reasons) == 0,
        "reasons": reasons,
        "version": row["version"],
    }


def application_payload(conn, row: Any, user: Dict[str, Any]) -> Dict[str, Any]:
    """Full application payload shared by every read and mutation endpoint.

    Keeping the shape identical means the UI can replace its local record after any
    transition without losing derived data such as the selection guard or threads.
    """
    data = application_dict(conn, row)
    data["threads"] = thread_dict(conn, row["id"])
    data["selection_guard"] = selection_guard(conn, row, user)
    data["allowed_channels"] = ["RESIDENT_BRGY", "BRGY_LGU"] if user["role"] == "BARANGAY" else ["BRGY_LGU"]
    return data


@app.post("/api/v1/applications/{application_id}/clear")
def clear_application(application_id: str, authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "BARANGAY")
    with get_db() as conn:
        row = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Application not found."})
        app_scope(user, row)
        docs = conn.execute(
            "SELECT * FROM application_documents WHERE application_id = ?", (application_id,)
        ).fetchall()
        blocking = [doc for doc in docs if doc["status"] in ("FLAGGED_FOR_REVIEW", "OCR_PROCESSING", "NEEDS_REPLACEMENT", "ESCALATED")]
        if blocking:
            raise HTTPException(
                status_code=409,
                detail={
                    "code": "UNRESOLVED_DOCUMENTS",
                    "message": f"{len(blocking)} document(s) still need resolution before clearance.",
                    "documents": [document_dict(doc) for doc in blocking],
                },
            )
        if row["barangay_review"] == "CLEARED":
            return {"application": application_payload(conn, row, user), "already_cleared": True}
        conn.execute(
            "UPDATE applications SET stage = 'BRGY_CLEARED', barangay_review = 'CLEARED', version = version + 1, updated_at = ? WHERE id = ?",
            (now_iso(), application_id),
        )
        audit(conn, user, "APPLICATION_CLEARED", "APPLICATION", application_id, "PENDING", "CLEARED", "All documents verified.")
        updated = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        data = application_payload(conn, updated, user)
    return {"application": data}


@app.post("/api/v1/applications/{application_id}/escalate")
def escalate_application(
    application_id: str,
    body: Dict[str, Any] = Body(...),
    authorization: str = Header(default=""),
) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "BARANGAY")
    remark = (body.get("remark") or "").strip()
    if not remark:
        raise HTTPException(status_code=400, detail={"code": "REMARK_REQUIRED", "message": "An escalation remark is required."})
    with get_db() as conn:
        row = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Application not found."})
        app_scope(user, row)
        previous = row["stage"]
        conn.execute(
            "UPDATE applications SET stage = 'ESCALATED', barangay_review = 'ESCALATED', version = version + 1, updated_at = ? WHERE id = ?",
            (now_iso(), application_id),
        )
        audit(conn, user, "APPLICATION_ESCALATED", "APPLICATION", application_id, previous, "ESCALATED", remark)
        updated = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        data = application_payload(conn, updated, user)
    return {"application": data}


@app.post("/api/v1/documents/{document_id}/review")
def review_document(
    document_id: str,
    body: Dict[str, Any] = Body(...),
    authorization: str = Header(default=""),
) -> Dict[str, Any]:
    user = auth_user(authorization)
    action = (body.get("action") or "").upper()
    remark = (body.get("remark") or "").strip()
    with get_db() as conn:
        doc = conn.execute("SELECT * FROM application_documents WHERE id = ?", (document_id,)).fetchone()
        if not doc:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Document not found."})
        app_row = conn.execute("SELECT * FROM applications WHERE id = ?", (doc["application_id"],)).fetchone()
        app_scope(user, app_row)

        if action in ("NEEDS_REPLACEMENT", "ESCALATE", "REJECT") and not remark:
            raise HTTPException(status_code=400, detail={"code": "REMARK_REQUIRED", "message": "A remark is required for this document decision."})

        if user["role"] == "BARANGAY":
            mapping = {
                "VERIFY": "BRGY_VERIFIED",
                "NEEDS_REPLACEMENT": "NEEDS_REPLACEMENT",
                "ESCALATE": "ESCALATED",
            }
            if action not in mapping:
                raise HTTPException(status_code=403, detail={"code": "ROLE_FORBIDDEN", "message": "Barangay staff cannot perform this document action."})
        else:
            mapping = {"VERIFY": "LGU_VERIFIED", "REJECT": "REJECTED"}
            if action not in mapping:
                raise HTTPException(status_code=403, detail={"code": "ROLE_FORBIDDEN", "message": "LGU officers cannot perform this document action."})
            if doc["status"] != "ESCALATED":
                raise HTTPException(status_code=409, detail={"code": "NOT_ESCALATED", "message": "LGU can only adjudicate escalated documents."})

        previous = doc["status"]
        conn.execute(
            """UPDATE application_documents SET status = ?, review_remark = ?, reviewed_by = ?, reviewed_at = ?
               WHERE id = ?""",
            (mapping[action], remark or doc["review_remark"], user["full_name"], now_iso(), document_id),
        )

        if action == "ESCALATE":
            conn.execute(
                "UPDATE applications SET stage = 'ESCALATED', barangay_review = 'ESCALATED', version = version + 1, updated_at = ? WHERE id = ?",
                (now_iso(), doc["application_id"]),
            )
        elif user["role"] == "LGU" and action in ("VERIFY", "REJECT"):
            remaining = conn.execute(
                "SELECT COUNT(*) AS c FROM application_documents WHERE application_id = ? AND status = 'ESCALATED'",
                (doc["application_id"],),
            ).fetchone()["c"]
            if remaining == 0 and action == "VERIFY":
                conn.execute(
                    "UPDATE applications SET stage = 'BRGY_CLEARED', barangay_review = 'CLEARED', lgu_review = 'VERIFIED', version = version + 1, updated_at = ? WHERE id = ?",
                    (now_iso(), doc["application_id"]),
                )
        audit(conn, user, f"DOCUMENT_{action}", "DOCUMENT", document_id, previous, mapping[action], remark or None)
        updated = conn.execute("SELECT * FROM application_documents WHERE id = ?", (document_id,)).fetchone()
        app_updated = conn.execute("SELECT * FROM applications WHERE id = ?", (doc["application_id"],)).fetchone()
        data = application_payload(conn, app_updated, user)
    return {"document": document_dict(updated), "application": data}


@app.post("/api/v1/applications/{application_id}/select")
def select_application(
    application_id: str,
    body: Dict[str, Any] = Body(default={}),
    authorization: str = Header(default=""),
) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "LGU")
    with get_db() as conn:
        row = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Application not found."})
        program = conn.execute("SELECT * FROM programs WHERE id = ?", (row["program_id"],)).fetchone()
        if program["lgu_id"] != user["lgu_id"]:
            raise HTTPException(status_code=403, detail={"code": "OUT_OF_SCOPE", "message": "This application belongs to another LGU."})
        expected_version = body.get("version")
        if expected_version is not None and int(expected_version) != row["version"]:
            raise HTTPException(
                status_code=409,
                detail={"code": "STALE_VERSION", "message": "This record changed since you opened it. Reload and try again."},
            )
        guard = selection_guard(conn, row, user)
        if not guard["allowed"]:
            raise HTTPException(
                status_code=409,
                detail={"code": "SELECTION_GUARD_FAILED", "message": guard["reasons"][0], "reasons": guard["reasons"]},
            )
        remark = (body.get("remark") or "Selected for program assistance.").strip()
        conn.execute(
            """UPDATE applications SET stage = 'LGU_SELECTED', lgu_review = 'VERIFIED',
               selection_remark = ?, version = version + 1, updated_at = ? WHERE id = ?""",
            (remark, now_iso(), application_id),
        )
        audit(conn, user, "APPLICANT_SELECTED", "APPLICATION", application_id, row["stage"], "LGU_SELECTED", remark)
        updated = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        data = application_payload(conn, updated, user)
    return {"application": data}


@app.post("/api/v1/applications/{application_id}/deselect")
def deselect_application(
    application_id: str,
    body: Dict[str, Any] = Body(default={}),
    authorization: str = Header(default=""),
) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "LGU")
    with get_db() as conn:
        row = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Application not found."})
        if row["stage"] == "DISTRIBUTED":
            raise HTTPException(status_code=409, detail={"code": "ALREADY_DISTRIBUTED", "message": "A distributed payout cannot be undone."})
        remark = (body.get("remark") or "Returned to the cleared queue.").strip()
        conn.execute(
            "UPDATE applications SET stage = 'BRGY_CLEARED', lgu_review = 'PENDING', selection_remark = ?, version = version + 1, updated_at = ? WHERE id = ?",
            (remark, now_iso(), application_id),
        )
        audit(conn, user, "APPLICANT_NOT_SELECTED", "APPLICATION", application_id, row["stage"], "BRGY_CLEARED", remark)
        updated = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        data = application_payload(conn, updated, user)
    return {"application": data}


# --------------------------------------------------------------------------
# Walk-in assist
# --------------------------------------------------------------------------

@app.post("/api/v1/brgy/walk-in-assist")
def walk_in_assist(body: Dict[str, Any] = Body(...), authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "BARANGAY")
    resident_id = body.get("resident_id")
    program_id = body.get("program_id")
    documents = body.get("documents") or []
    if not program_id:
        raise HTTPException(status_code=400, detail={"code": "PROGRAM_REQUIRED", "message": "Select a program."})
    if not resident_id and not body.get("first_name"):
        raise HTTPException(status_code=400, detail={"code": "RESIDENT_REQUIRED", "message": "Select or create a resident."})
    with get_db() as conn:
        program = conn.execute("SELECT * FROM programs WHERE id = ? AND status = 'PUBLISHED'", (program_id,)).fetchone()
        if not program:
            raise HTTPException(status_code=404, detail={"code": "PROGRAM_NOT_FOUND", "message": "Published program not found."})
        if resident_id:
            resident = conn.execute("SELECT * FROM residents WHERE id = ?", (resident_id,)).fetchone()
            if not resident:
                raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Resident not found."})
            scope_barangay(user, resident["barangay_id"])
        else:
            resident_id = new_id("res")
            ts = now_iso()
            conn.execute(
                """INSERT INTO residents
                   (id, barangay_id, first_name, middle_name, last_name, sex, birthdate, civil_status,
                    contact_number, email, address, household_size, monthly_income, occupation,
                    residency_status, id_document_type, id_document_number, submitted_at, created_at, updated_at)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    resident_id, user["barangay_id"], body.get("first_name", ""), body.get("middle_name", ""),
                    body.get("last_name", ""), body.get("sex", "Female"), body.get("birthdate", "1990-01-01"),
                    body.get("civil_status", "Single"), body.get("contact_number", ""), body.get("email"),
                    body.get("address", ""), int(body.get("household_size") or 1),
                    float(body.get("monthly_income") or 0), body.get("occupation", ""),
                    "PENDING_REVIEW", body.get("id_document_type", "Valid Government ID"),
                    body.get("id_document_number", ""), ts, ts, ts,
                ),
            )
            resident = conn.execute("SELECT * FROM residents WHERE id = ?", (resident_id,)).fetchone()
            audit(conn, user, "RESIDENT_CREATED", "RESIDENT", resident_id, None, "PENDING_REVIEW", "Walk-in assisted intake.")

        reference = next_reference(conn)
        application_id = new_id("app")
        ts = now_iso()
        snapshot = build_snapshot(conn, program, resident, documents)
        conn.execute(
            """INSERT INTO applications
               (id, reference_no, program_id, resident_id, barangay_id, stage, barangay_review, lgu_review,
                version, snapshot_json, submitted_at, updated_at)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
            (application_id, reference, program_id, resident_id, resident["barangay_id"], "SUBMITTED", "PENDING", "PENDING", 1, json.dumps(snapshot), ts, ts),
        )
        if not documents:
            slots = program_documents(conn, program_id)
            documents = [
                {
                    "document_type": slot["document_type"],
                    "file_name": f"{slot['document_type'].lower().replace(' ', '_')}.pdf",
                }
                for slot in slots
            ]
        for index, doc in enumerate(documents):
            conn.execute(
                """INSERT INTO application_documents
                   (id, application_id, document_type, label, file_name, file_size, uploaded_at, status,
                    ocr_confidence, ocr_fields_json)
                   VALUES (?,?,?,?,?,?,?,?,?,?)""",
                (
                    f"{application_id}-doc-{index + 1}", application_id, doc.get("document_type", "Supporting document"),
                    doc.get("document_type", "Supporting document"), doc.get("file_name", "walk_in_scan.pdf"),
                    doc.get("file_size", "1.2 MB"), ts, doc.get("status", "AUTO_CONSISTENT"),
                    doc.get("ocr_confidence", 92), json.dumps(doc.get("ocr_fields", [])),
                ),
            )
        for channel in ("RESIDENT_BRGY", "BRGY_LGU"):
            conn.execute(
                "INSERT INTO case_threads (id, application_id, channel, created_at) VALUES (?,?,?,?)",
                (f"{application_id}-{channel.lower()}", application_id, channel, ts),
            )
        audit(conn, user, "WALK_IN_SUBMITTED", "APPLICATION", application_id, None, "SUBMITTED", f"Walk-in intake for {reference}.")
        row = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        data = application_payload(conn, row, user)
    return {"application": data}


# --------------------------------------------------------------------------
# Programs
# --------------------------------------------------------------------------

@app.get("/api/v1/programs")
def list_programs(authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    with get_db() as conn:
        if user["role"] == "BARANGAY":
            rows = conn.execute(
                "SELECT * FROM programs WHERE status = 'PUBLISHED' AND lgu_id = ? ORDER BY title", (user["lgu_id"],)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM programs WHERE lgu_id = ? ORDER BY CASE status WHEN 'PUBLISHED' THEN 0 WHEN 'DRAFT' THEN 1 ELSE 2 END, title",
                (user["lgu_id"],),
            ).fetchall()
        programs = [program_dict(conn, row) for row in rows]
    return {"programs": programs, "total": len(programs)}


@app.get("/api/v1/programs/{program_id}")
def get_program(program_id: str, authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    with get_db() as conn:
        row = conn.execute("SELECT * FROM programs WHERE id = ?", (program_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Program not found."})
        if user["role"] == "LGU" and row["lgu_id"] != user["lgu_id"]:
            raise HTTPException(status_code=403, detail={"code": "OUT_OF_SCOPE", "message": "Program belongs to another LGU."})
        if row["kb_status"] == "INDEXING" and row["kb_updated_at"]:
            started = datetime.fromisoformat(row["kb_updated_at"])
            if datetime.now() - started > timedelta(seconds=3):
                conn.execute("UPDATE programs SET kb_status = 'CURRENT', kb_updated_at = ? WHERE id = ?", (now_iso(), program_id))
                row = conn.execute("SELECT * FROM programs WHERE id = ?", (program_id,)).fetchone()
        data = program_dict(conn, row)
    return {"program": data}


def program_payload(conn, body: Dict[str, Any], existing: Optional[Any] = None) -> Dict[str, Any]:
    title = (body.get("title") or (existing["title"] if existing else "")).strip()
    if not title:
        raise HTTPException(status_code=400, detail={"code": "TITLE_REQUIRED", "message": "Program title is required."})
    return {
        "title": title,
        "category": body.get("category") or (existing["category"] if existing else "General Assistance"),
        "description": body.get("description") or (existing["description"] if existing else ""),
        "aid_amount": float(body.get("aid_amount", existing["aid_amount"] if existing else 0) or 0),
        "slots": int(body.get("slots", existing["slots"] if existing else 0) or 0),
        "deadline": body.get("deadline", existing["deadline"] if existing else None) or None,
    }


def replace_rules(conn, program_id: str, rules: List[Dict[str, Any]]) -> None:
    conn.execute("DELETE FROM program_rules WHERE program_id = ?", (program_id,))
    for index, rule in enumerate(rules):
        if not rule.get("field"):
            continue
        conn.execute(
            "INSERT INTO program_rules (id, program_id, field, operator, value, label, sort_order) VALUES (?,?,?,?,?,?,?)",
            (
                new_id("rule"), program_id, rule["field"], rule.get("operator", "=="),
                str(rule.get("value", "")), rule.get("label") or "", index,
            ),
        )


def replace_documents(conn, program_id: str, documents: List[Dict[str, Any]]) -> None:
    conn.execute("DELETE FROM program_documents WHERE program_id = ?", (program_id,))
    for index, doc in enumerate(documents):
        name = doc.get("document_type") or doc.get("label")
        if not name:
            continue
        conn.execute(
            "INSERT INTO program_documents (id, program_id, document_type, label, required, sort_order) VALUES (?,?,?,?,?,?)",
            (new_id("slot"), program_id, name, doc.get("label") or name, 1 if doc.get("required", True) else 0, index),
        )


@app.post("/api/v1/programs")
def create_program(body: Dict[str, Any] = Body(...), authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "LGU")
    with get_db() as conn:
        payload = program_payload(conn, body)
        program_id = new_id("prog")
        ts = now_iso()
        conn.execute(
            """INSERT INTO programs
               (id, lgu_id, title, category, description, aid_amount, slots, deadline, status, kb_status, created_at, updated_at)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
            (
                program_id, user["lgu_id"], payload["title"], payload["category"], payload["description"],
                payload["aid_amount"], payload["slots"], payload["deadline"], "DRAFT", "STALE", ts, ts,
            ),
        )
        replace_rules(conn, program_id, body.get("rules") or [])
        replace_documents(conn, program_id, body.get("documents") or [])
        audit(conn, user, "PROGRAM_CREATED", "PROGRAM", program_id, None, "DRAFT", payload["title"])
        row = conn.execute("SELECT * FROM programs WHERE id = ?", (program_id,)).fetchone()
        data = program_dict(conn, row)
    return {"program": data}


@app.put("/api/v1/programs/{program_id}")
def update_program(program_id: str, body: Dict[str, Any] = Body(...), authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "LGU")
    with get_db() as conn:
        row = conn.execute("SELECT * FROM programs WHERE id = ?", (program_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Program not found."})
        if row["lgu_id"] != user["lgu_id"]:
            raise HTTPException(status_code=403, detail={"code": "OUT_OF_SCOPE", "message": "Program belongs to another LGU."})
        payload = program_payload(conn, body, row)
        conn.execute(
            """UPDATE programs SET title = ?, category = ?, description = ?, aid_amount = ?, slots = ?,
               deadline = ?, kb_status = 'STALE', updated_at = ? WHERE id = ?""",
            (
                payload["title"], payload["category"], payload["description"], payload["aid_amount"],
                payload["slots"], payload["deadline"], now_iso(), program_id,
            ),
        )
        if "rules" in body:
            replace_rules(conn, program_id, body.get("rules") or [])
        if "documents" in body:
            replace_documents(conn, program_id, body.get("documents") or [])
        audit(conn, user, "PROGRAM_UPDATED", "PROGRAM", program_id, row["status"], row["status"], "Metadata, rules or document slots updated.")
        updated = conn.execute("SELECT * FROM programs WHERE id = ?", (program_id,)).fetchone()
        data = program_dict(conn, updated)
    return {"program": data}


@app.post("/api/v1/programs/{program_id}/publish")
def publish_program(program_id: str, authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "LGU")
    with get_db() as conn:
        row = conn.execute("SELECT * FROM programs WHERE id = ?", (program_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Program not found."})
        rules = program_rules(conn, program_id)
        if not rules:
            raise HTTPException(status_code=409, detail={"code": "NO_RULES", "message": "Add at least one eligibility rule before publishing."})
        conn.execute(
            "UPDATE programs SET status = 'PUBLISHED', kb_status = 'STALE', updated_at = ? WHERE id = ?",
            (now_iso(), program_id),
        )
        audit(conn, user, "PROGRAM_PUBLISHED", "PROGRAM", program_id, row["status"], "PUBLISHED", None)
        updated = conn.execute("SELECT * FROM programs WHERE id = ?", (program_id,)).fetchone()
        data = program_dict(conn, updated)
    return {"program": data}


@app.post("/api/v1/programs/{program_id}/archive")
def archive_program(program_id: str, authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "LGU")
    with get_db() as conn:
        row = conn.execute("SELECT * FROM programs WHERE id = ?", (program_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Program not found."})
        conn.execute("UPDATE programs SET status = 'ARCHIVED', updated_at = ? WHERE id = ?", (now_iso(), program_id))
        audit(conn, user, "PROGRAM_ARCHIVED", "PROGRAM", program_id, row["status"], "ARCHIVED", None)
        updated = conn.execute("SELECT * FROM programs WHERE id = ?", (program_id,)).fetchone()
        data = program_dict(conn, updated)
    return {"program": data}


@app.post("/api/v1/programs/{program_id}/reindex")
def reindex_program(program_id: str, authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "LGU")
    with get_db() as conn:
        row = conn.execute("SELECT * FROM programs WHERE id = ?", (program_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Program not found."})
        conn.execute(
            "UPDATE programs SET kb_status = 'INDEXING', kb_updated_at = ? WHERE id = ?", (now_iso(), program_id)
        )
        audit(conn, user, "KB_REINDEX_STARTED", "PROGRAM", program_id, row["kb_status"], "INDEXING", None)
        updated = conn.execute("SELECT * FROM programs WHERE id = ?", (program_id,)).fetchone()
        data = program_dict(conn, updated)
    return {"program": data}


@app.post("/api/v1/programs/{program_id}/simulate")
def simulate_program(program_id: str, body: Dict[str, Any] = Body(default={}), authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    with get_db() as conn:
        row = conn.execute("SELECT * FROM programs WHERE id = ?", (program_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Program not found."})
        rules = body.get("rules")
        if rules is None:
            rules = program_rules(conn, program_id)
        resident_id = body.get("resident_id")
        if resident_id:
            resident = conn.execute("SELECT * FROM residents WHERE id = ?", (resident_id,)).fetchone()
            if not resident:
                raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Resident not found."})
            profile = resident_profile(rowdict(resident))
            label = f"{resident['first_name']} {resident['last_name']}"
        else:
            profile = body.get("profile") or {}
            profile["age"] = compute_age(profile.get("birthdate"))
            label = body.get("label") or "Custom profile"
        results = evaluate_rules(rules, profile)
        summary = summarize(results)
    return {"results": results, "summary": summary, "profile_label": label}


# --------------------------------------------------------------------------
# Distributions
# --------------------------------------------------------------------------

@app.get("/api/v1/distributions")
def list_distributions(authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "LGU")
    with get_db() as conn:
        rows = conn.execute(
            """SELECT a.id AS application_id, a.reference_no, a.stage, a.updated_at, a.selection_remark,
                      p.id AS program_id, p.title AS program_title, p.aid_amount,
                      r.id AS resident_id, r.first_name, r.last_name, r.address,
                      b.name AS barangay_name,
                      d.id AS distribution_id, d.amount, d.method, d.reference, d.distributed_at
               FROM applications a
               JOIN programs p ON p.id = a.program_id
               JOIN residents r ON r.id = a.resident_id
               JOIN barangays b ON b.id = a.barangay_id
               LEFT JOIN distributions d ON d.application_id = a.id
               WHERE p.lgu_id = ? AND a.stage IN ('LGU_SELECTED','DISTRIBUTED')
               ORDER BY CASE a.stage WHEN 'LGU_SELECTED' THEN 0 ELSE 1 END, a.updated_at DESC""",
            (user["lgu_id"],),
        ).fetchall()
        items = []
        for row in rows:
            item = rowdict(row)
            item["resident_name"] = f"{row['first_name']} {row['last_name']}"
            items.append(item)
    return {
        "distributions": items,
        "pending": [item for item in items if item["stage"] == "LGU_SELECTED"],
        "completed": [item for item in items if item["stage"] == "DISTRIBUTED"],
    }


@app.post("/api/v1/distributions/{application_id}/record")
def record_distribution(application_id: str, body: Dict[str, Any] = Body(default={}), authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "LGU")
    with get_db() as conn:
        row = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Application not found."})
        if row["stage"] != "LGU_SELECTED":
            raise HTTPException(status_code=409, detail={"code": "NOT_SELECTED", "message": "Only selected beneficiaries can receive a payout."})
        program = conn.execute("SELECT * FROM programs WHERE id = ?", (row["program_id"],)).fetchone()
        amount = float(body.get("amount", program["aid_amount"]) or program["aid_amount"])
        method = body.get("method") or "Cash payout"
        reference = body.get("reference") or f"PAY-2026-{uuid.uuid4().int % 10000:04d}"
        distribution_id = new_id("dist")
        conn.execute(
            """INSERT INTO distributions
               (id, application_id, program_id, resident_id, amount, method, reference, distributed_at, recorded_by)
               VALUES (?,?,?,?,?,?,?,?,?)""",
            (distribution_id, application_id, row["program_id"], row["resident_id"], amount, method, reference, now_iso(), user["full_name"]),
        )
        conn.execute(
            "UPDATE applications SET stage = 'DISTRIBUTED', version = version + 1, updated_at = ? WHERE id = ?",
            (now_iso(), application_id),
        )
        audit(conn, user, "DISTRIBUTION_RECORDED", "DISTRIBUTION", distribution_id, "LGU_SELECTED", "DISTRIBUTED", f"{method} — {reference}")
        updated = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        data = application_payload(conn, updated, user)
    return {"application": data, "distribution_id": distribution_id, "reference": reference}


@app.post("/api/v1/distributions/batch")
def record_batch(body: Dict[str, Any] = Body(...), authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "LGU")
    ids = body.get("application_ids") or []
    if not ids:
        raise HTTPException(status_code=400, detail={"code": "NO_SELECTION", "message": "Select at least one beneficiary."})
    recorded = []
    with get_db() as conn:
        for application_id in ids:
            row = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
            if not row or row["stage"] != "LGU_SELECTED":
                continue
            program = conn.execute("SELECT * FROM programs WHERE id = ?", (row["program_id"],)).fetchone()
            amount = float(program["aid_amount"])
            reference = f"PAY-2026-{uuid.uuid4().int % 10000:04d}"
            distribution_id = new_id("dist")
            conn.execute(
                """INSERT INTO distributions
                   (id, application_id, program_id, resident_id, amount, method, reference, distributed_at, recorded_by)
                   VALUES (?,?,?,?,?,?,?,?,?)""",
                (distribution_id, application_id, row["program_id"], row["resident_id"], amount, body.get("method") or "Batch cash payout", reference, now_iso(), user["full_name"]),
            )
            conn.execute(
                "UPDATE applications SET stage = 'DISTRIBUTED', version = version + 1, updated_at = ? WHERE id = ?",
                (now_iso(), application_id),
            )
            audit(conn, user, "DISTRIBUTION_RECORDED", "DISTRIBUTION", distribution_id, "LGU_SELECTED", "DISTRIBUTED", f"Batch payout — {reference}")
            recorded.append(application_id)
    return {"recorded": recorded, "count": len(recorded)}


# --------------------------------------------------------------------------
# Messaging
# --------------------------------------------------------------------------

@app.get("/api/v1/threads/{application_id}")
def get_threads(application_id: str, authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    with get_db() as conn:
        row = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Application not found."})
        app_scope(user, row)
        return {
            "application_id": application_id,
            "reference_no": row["reference_no"],
            "threads": thread_dict(conn, application_id),
            "allowed_channels": ["RESIDENT_BRGY", "BRGY_LGU"] if user["role"] == "BARANGAY" else ["BRGY_LGU"],
        }


@app.post("/api/v1/threads/{application_id}/messages")
def send_message(application_id: str, body: Dict[str, Any] = Body(...), authorization: str = Header(default="")) -> Dict[str, Any]:
    user = auth_user(authorization)
    channel = (body.get("channel") or "").upper()
    text = (body.get("body") or "").strip()
    language = body.get("language") or "en"
    if channel not in ("RESIDENT_BRGY", "BRGY_LGU"):
        raise HTTPException(status_code=403, detail={"code": "CHANNEL_FORBIDDEN", "message": "This messaging channel does not exist."})
    if user["role"] == "LGU" and channel != "BRGY_LGU":
        raise HTTPException(status_code=403, detail={"code": "CHANNEL_FORBIDDEN", "message": "Direct resident messaging is restricted to Barangay personnel."})
    if not text:
        raise HTTPException(status_code=400, detail={"code": "EMPTY_MESSAGE", "message": "Write a message first."})
    with get_db() as conn:
        row = conn.execute("SELECT * FROM applications WHERE id = ?", (application_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Application not found."})
        app_scope(user, row)
        thread = conn.execute(
            "SELECT * FROM case_threads WHERE application_id = ? AND channel = ?", (application_id, channel)
        ).fetchone()
        if not thread:
            thread_id = new_id("thread")
            conn.execute(
                "INSERT INTO case_threads (id, application_id, channel, created_at) VALUES (?,?,?,?)",
                (thread_id, application_id, channel, now_iso()),
            )
        else:
            thread_id = thread["id"]
        message_id = new_id("msg")
        conn.execute(
            "INSERT INTO case_messages (id, thread_id, sender_name, sender_role, body, language, created_at) VALUES (?,?,?,?,?,?,?)",
            (message_id, thread_id, user["full_name"], user["role"], text, language, now_iso()),
        )
        message = conn.execute("SELECT * FROM case_messages WHERE id = ?", (message_id,)).fetchone()
    return {"message": rowdict(message)}


# --------------------------------------------------------------------------
# Audit & exports
# --------------------------------------------------------------------------

@app.get("/api/v1/audit-logs")
def audit_logs(
    action: Optional[str] = None,
    entity_type: Optional[str] = None,
    role: Optional[str] = None,
    q: Optional[str] = None,
    authorization: str = Header(default=""),
) -> Dict[str, Any]:
    user = auth_user(authorization)
    require_role(user, "LGU")
    with get_db() as conn:
        clauses = ["1 = 1"]
        params: List[Any] = []
        if action and action != "ALL":
            clauses.append("action = ?")
            params.append(action)
        if entity_type and entity_type != "ALL":
            clauses.append("entity_type = ?")
            params.append(entity_type)
        if role and role != "ALL":
            clauses.append("role = ?")
            params.append(role)
        if q:
            clauses.append("(lower(actor_name) LIKE ? OR lower(action) LIKE ? OR lower(entity_id) LIKE ?)")
            params.extend([f"%{q.lower()}%"] * 3)
        rows = conn.execute(
            f"SELECT * FROM audit_logs WHERE {' AND '.join(clauses)} ORDER BY created_at DESC LIMIT 300",
            params,
        ).fetchall()
        actions = [row["action"] for row in conn.execute("SELECT DISTINCT action FROM audit_logs ORDER BY action").fetchall()]
    return {"logs": [rowdict(row) for row in rows], "actions": actions, "total": len(rows)}


@app.get("/api/v1/exports/applicants")
def export_applicants(format: str = "csv", authorization: str = Header(default="")) -> Any:
    user = auth_user(authorization)
    require_role(user, "LGU")
    with get_db() as conn:
        rows = conn.execute(
            """SELECT a.reference_no, r.first_name, r.last_name, b.name AS barangay, p.title AS program,
                      a.stage, a.barangay_review, a.snapshot_json, a.submitted_at
               FROM applications a
               JOIN programs p ON p.id = a.program_id
               JOIN residents r ON r.id = a.resident_id
               JOIN barangays b ON b.id = a.barangay_id
               WHERE p.lgu_id = ? ORDER BY a.submitted_at DESC""",
            (user["lgu_id"],),
        ).fetchall()
    records = []
    for row in rows:
        snapshot = json.loads(row["snapshot_json"] or "{}")
        summary = snapshot.get("summary") or {}
        records.append(
            {
                "reference_no": row["reference_no"],
                "resident": f"{row['first_name']} {row['last_name']}",
                "barangay": row["barangay"],
                "program": row["program"],
                "stage": row["stage"],
                "barangay_review": row["barangay_review"],
                "rules_met": f"{summary.get('met', 0)}/{summary.get('total', 0)}",
                "submitted_at": row["submitted_at"],
            }
        )
    if format == "json":
        return JSONResponse(records)
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=list(records[0].keys()) if records else ["reference_no"])
    writer.writeheader()
    writer.writerows(records)
    return PlainTextResponse(buffer.getvalue(), media_type="text/csv", headers={
        "Content-Disposition": "attachment; filename=qualifil-applicants.csv"
    })


@app.post("/api/v1/dev/reset")
def dev_reset(authorization: str = Header(default="")) -> Dict[str, Any]:
    auth_user(authorization)
    seed(force=True)
    return {"ok": True, "message": "Demo data restored."}


@app.get("/api/v1/health")
def health() -> Dict[str, str]:
    return {"status": "ok", "service": "qualifil-web"}
