"""SQLite connection, schema DDL and append-only audit triggers for Qualifil Web."""

from __future__ import annotations

import os
import sqlite3
from contextlib import contextmanager
from typing import Iterator

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "qualifil_web.db")

SCHEMA = """
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS lgus (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    short_name    TEXT NOT NULL,
    region        TEXT NOT NULL,
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS barangays (
    id            TEXT PRIMARY KEY,
    lgu_id        TEXT NOT NULL REFERENCES lgus(id),
    name          TEXT NOT NULL,
    city          TEXT NOT NULL,
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS staff_users (
    id            TEXT PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE,
    password      TEXT NOT NULL,
    full_name     TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('ADMIN', 'BARANGAY', 'LGU')),
    barangay_id   TEXT REFERENCES barangays(id),
    lgu_id        TEXT REFERENCES lgus(id),
    position      TEXT NOT NULL,
    is_active     INTEGER NOT NULL DEFAULT 1,
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS staff_requests (
    id             TEXT PRIMARY KEY,
    full_name      TEXT NOT NULL,
    email          TEXT NOT NULL,
    password       TEXT NOT NULL,
    requested_role TEXT NOT NULL CHECK (requested_role IN ('BARANGAY', 'LGU')),
    position       TEXT NOT NULL,
    barangay_id    TEXT REFERENCES barangays(id),
    lgu_id         TEXT REFERENCES lgus(id),
    note           TEXT,
    status         TEXT NOT NULL DEFAULT 'PENDING'
                   CHECK (status IN ('PENDING','APPROVED','REJECTED')),
    created_at     TEXT NOT NULL,
    reviewed_at    TEXT,
    reviewed_by    TEXT,
    review_remark  TEXT
);

CREATE TABLE IF NOT EXISTS app_settings (
    key        TEXT PRIMARY KEY,
    value      TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    updated_by TEXT
);

CREATE TABLE IF NOT EXISTS residents (
    id                 TEXT PRIMARY KEY,
    barangay_id        TEXT NOT NULL REFERENCES barangays(id),
    first_name         TEXT NOT NULL,
    middle_name        TEXT,
    last_name          TEXT NOT NULL,
    sex                TEXT NOT NULL,
    birthdate          TEXT NOT NULL,
    civil_status       TEXT NOT NULL,
    contact_number     TEXT,
    email              TEXT,
    address            TEXT NOT NULL,
    household_size     INTEGER NOT NULL DEFAULT 1,
    monthly_income     REAL NOT NULL DEFAULT 0,
    occupation         TEXT,
    residency_status   TEXT NOT NULL DEFAULT 'PENDING_REVIEW'
                       CHECK (residency_status IN ('PENDING_REVIEW','VERIFIED','NEEDS_CORRECTION','REJECTED')),
    id_document_type   TEXT,
    id_document_number TEXT,
    submitted_at       TEXT NOT NULL,
    reviewed_at        TEXT,
    review_remark      TEXT,
    created_at         TEXT NOT NULL,
    updated_at         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS duplicate_flags (
    id                  TEXT PRIMARY KEY,
    resident_id         TEXT NOT NULL REFERENCES residents(id),
    matched_resident_id TEXT NOT NULL REFERENCES residents(id),
    match_score         INTEGER NOT NULL,
    reasons_json        TEXT NOT NULL,
    status              TEXT NOT NULL DEFAULT 'OPEN'
                        CHECK (status IN ('OPEN','RESOLVED_DISTINCT','RESOLVED_MERGED','RESOLVED_REJECTED')),
    created_at          TEXT NOT NULL,
    resolved_at         TEXT,
    resolved_by         TEXT,
    remark              TEXT
);

CREATE TABLE IF NOT EXISTS programs (
    id            TEXT PRIMARY KEY,
    lgu_id        TEXT NOT NULL REFERENCES lgus(id),
    title         TEXT NOT NULL,
    category      TEXT NOT NULL,
    description   TEXT NOT NULL,
    aid_amount    REAL NOT NULL DEFAULT 0,
    slots         INTEGER NOT NULL DEFAULT 0,
    deadline      TEXT,
    status        TEXT NOT NULL DEFAULT 'DRAFT'
                  CHECK (status IN ('DRAFT','PUBLISHED','ARCHIVED')),
    kb_status     TEXT NOT NULL DEFAULT 'STALE'
                  CHECK (kb_status IN ('STALE','INDEXING','CURRENT')),
    kb_updated_at TEXT,
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS program_rules (
    id          TEXT PRIMARY KEY,
    program_id  TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
    field       TEXT NOT NULL,
    operator    TEXT NOT NULL,
    value       TEXT NOT NULL,
    label       TEXT NOT NULL,
    sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS program_documents (
    id            TEXT PRIMARY KEY,
    program_id    TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL,
    label         TEXT NOT NULL,
    required      INTEGER NOT NULL DEFAULT 1,
    sort_order    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS applications (
    id                TEXT PRIMARY KEY,
    reference_no      TEXT NOT NULL UNIQUE,
    program_id        TEXT NOT NULL REFERENCES programs(id),
    resident_id       TEXT NOT NULL REFERENCES residents(id),
    barangay_id       TEXT NOT NULL REFERENCES barangays(id),
    stage             TEXT NOT NULL DEFAULT 'SUBMITTED'
                      CHECK (stage IN ('SUBMITTED','BRGY_CLEARED','ESCALATED','LGU_SELECTED','DISTRIBUTED','REJECTED')),
    barangay_review   TEXT NOT NULL DEFAULT 'PENDING'
                      CHECK (barangay_review IN ('PENDING','CLEARED','ESCALATED')),
    lgu_review        TEXT NOT NULL DEFAULT 'PENDING'
                      CHECK (lgu_review IN ('PENDING','VERIFIED','REJECTED')),
    version           INTEGER NOT NULL DEFAULT 1,
    snapshot_json     TEXT NOT NULL,
    submitted_at      TEXT NOT NULL,
    updated_at        TEXT NOT NULL,
    selection_remark  TEXT
);

CREATE TABLE IF NOT EXISTS application_documents (
    id              TEXT PRIMARY KEY,
    application_id  TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    document_type   TEXT NOT NULL,
    label           TEXT NOT NULL,
    file_name       TEXT NOT NULL,
    file_size       TEXT NOT NULL,
    uploaded_at     TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'OCR_PROCESSING'
                    CHECK (status IN ('OCR_PROCESSING','AUTO_CONSISTENT','FLAGGED_FOR_REVIEW',
                                      'BRGY_VERIFIED','NEEDS_REPLACEMENT','ESCALATED',
                                      'LGU_VERIFIED','REJECTED')),
    ocr_confidence  INTEGER NOT NULL DEFAULT 0,
    ocr_fields_json TEXT NOT NULL DEFAULT '[]',
    review_remark   TEXT,
    reviewed_by     TEXT,
    reviewed_at     TEXT
);

CREATE TABLE IF NOT EXISTS case_threads (
    id              TEXT PRIMARY KEY,
    application_id  TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    channel         TEXT NOT NULL CHECK (channel IN ('RESIDENT_BRGY','BRGY_LGU')),
    created_at      TEXT NOT NULL,
    UNIQUE (application_id, channel)
);

CREATE TABLE IF NOT EXISTS case_messages (
    id          TEXT PRIMARY KEY,
    thread_id   TEXT NOT NULL REFERENCES case_threads(id) ON DELETE CASCADE,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL,
    body        TEXT NOT NULL,
    language    TEXT NOT NULL DEFAULT 'en',
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS distributions (
    id             TEXT PRIMARY KEY,
    application_id TEXT NOT NULL REFERENCES applications(id),
    program_id     TEXT NOT NULL REFERENCES programs(id),
    resident_id    TEXT NOT NULL REFERENCES residents(id),
    amount         REAL NOT NULL,
    method         TEXT NOT NULL,
    reference      TEXT NOT NULL,
    distributed_at TEXT NOT NULL,
    recorded_by    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id            TEXT PRIMARY KEY,
    actor_name    TEXT NOT NULL,
    role          TEXT NOT NULL,
    action        TEXT NOT NULL,
    entity_type   TEXT NOT NULL,
    entity_id     TEXT NOT NULL,
    previous_state TEXT,
    new_state     TEXT,
    remark        TEXT,
    created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_residents_barangay ON residents(barangay_id);
CREATE INDEX IF NOT EXISTS idx_applications_barangay ON applications(barangay_id);
CREATE INDEX IF NOT EXISTS idx_applications_stage ON applications(stage);
CREATE INDEX IF NOT EXISTS idx_documents_application ON application_documents(application_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);

CREATE TRIGGER IF NOT EXISTS audit_logs_no_update
BEFORE UPDATE ON audit_logs
BEGIN
    SELECT RAISE(ABORT, 'audit_logs are append-only');
END;

CREATE TRIGGER IF NOT EXISTS audit_logs_no_delete
BEFORE DELETE ON audit_logs
BEGIN
    SELECT RAISE(ABORT, 'audit_logs are append-only');
END;
"""


def connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, timeout=15, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


@contextmanager
def get_db() -> Iterator[sqlite3.Connection]:
    conn = connect()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    with get_db() as conn:
        # Demo auto-migration: earlier builds only allowed BARANGAY/LGU staff.
        legacy = conn.execute(
            "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'staff_users'"
        ).fetchone()
        if legacy and "'ADMIN'" not in (legacy["sql"] or ""):
            conn.execute("PRAGMA foreign_keys = OFF")
            for table in (
                "audit_logs",
                "distributions",
                "case_messages",
                "case_threads",
                "application_documents",
                "applications",
                "program_documents",
                "program_rules",
                "programs",
                "duplicate_flags",
                "residents",
                "staff_requests",
                "staff_users",
                "barangays",
                "lgus",
                "app_settings",
            ):
                conn.execute(f"DROP TABLE IF EXISTS {table}")
            conn.execute("PRAGMA foreign_keys = ON")
        conn.executescript(SCHEMA)
