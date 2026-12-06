"""Idempotent realistic seed data for the Qualifil Web demo backend.

LGU: City Social Welfare and Development Office (CSWDO) Silay City
Barangay: Brgy. Hawaiian (Barangay Hawaiian Hall), Silay City, Negros Occidental
Residents: every seeded resident lives in Brgy. Hawaiian only.
Programs: real, publicly known CSWDO / DSWD social welfare programs.
"""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timedelta
from typing import Any, Dict, List

from database import get_db, init_db
from rules import evaluate_rules, resident_profile, summarize

LGU_ID = "lgu-cswdo-silay"
BRGY_ID = "brgy-hawaiian"
RESIDENT_ADDRESS = "Brgy. Hawaiian, Silay City"

BARANGAYS = [
    (BRGY_ID, "Brgy. Hawaiian", "Silay City"),
]

STAFF = [
    {
        "id": "staff-admin",
        "email": "admin@qualifil.gov.ph",
        "password": "qualifil123",
        "full_name": "Eduardo S. Villamor",
        "role": "ADMIN",
        "barangay_id": None,
        "lgu_id": None,
        "position": "System Administrator",
    },
    {
        "id": "staff-brgy-hawaiian",
        "email": "brgy.hawaiian@qualifil.gov.ph",
        "password": "qualifil123",
        "full_name": "Maria Fe D. Salazar",
        "role": "BARANGAY",
        "barangay_id": BRGY_ID,
        "lgu_id": LGU_ID,
        "position": "Barangay Treasurer",
    },
    {
        "id": "staff-lgu-cswdo",
        "email": "lgu.cswdo@qualifil.gov.ph",
        "password": "qualifil123",
        "full_name": "Jonathan P. Mercado, RSW",
        "role": "LGU",
        "barangay_id": None,
        "lgu_id": LGU_ID,
        "position": "Social Welfare Officer II",
    },
]

RESIDENTS = [
    {
        "id": "res-1001",
        "barangay_id": BRGY_ID,
        "first_name": "Maria Clara",
        "middle_name": "Bautista",
        "last_name": "Santos",
        "sex": "Female",
        "birthdate": "1979-04-12",
        "civil_status": "Married",
        "contact_number": "0917 482 1130",
        "email": "maria.santos@example.ph",
        "address": RESIDENT_ADDRESS,
        "household_size": 4,
        "monthly_income": 9800,
        "occupation": "Sari-sari store owner",
        "residency_status": "VERIFIED",
        "id_document_type": "PhilSys National ID",
        "id_document_number": "1234-5678-9012",
        "submitted_at": "2026-11-02T08:20:00",
        "reviewed_at": "2026-11-03T10:05:00",
        "review_remark": "Identity confirmed against the barangay household record.",
    },
    {
        "id": "res-1002",
        "barangay_id": BRGY_ID,
        "first_name": "Juan Miguel",
        "middle_name": "Torres",
        "last_name": "Dela Cruz",
        "sex": "Male",
        "birthdate": "1996-11-03",
        "civil_status": "Single",
        "contact_number": "0995 220 4418",
        "email": "jm.delacruz@example.ph",
        "address": RESIDENT_ADDRESS,
        "household_size": 3,
        "monthly_income": 14200,
        "occupation": "Delivery rider",
        "residency_status": "PENDING_REVIEW",
        "id_document_type": "Driver's License",
        "id_document_number": "N01-22-004512",
        "submitted_at": "2026-11-28T14:42:00",
        "reviewed_at": None,
        "review_remark": None,
    },
    {
        "id": "res-1003",
        "barangay_id": BRGY_ID,
        "first_name": "Ana Liza",
        "middle_name": "Reyes",
        "last_name": "Villanueva",
        "sex": "Female",
        "birthdate": "1988-07-21",
        "civil_status": "Single",
        "contact_number": "0918 774 0021",
        "email": "analiza.v@example.ph",
        "address": RESIDENT_ADDRESS,
        "household_size": 5,
        "monthly_income": 10500,
        "occupation": "Laundry worker",
        "residency_status": "NEEDS_CORRECTION",
        "id_document_type": "Barangay Certificate",
        "id_document_number": "BC-2026-00931",
        "submitted_at": "2026-11-20T09:15:00",
        "reviewed_at": "2026-11-22T11:30:00",
        "review_remark": "Uploaded ID photo is blurry. Please resubmit a clear front-facing scan.",
    },
    {
        "id": "res-1004",
        "barangay_id": BRGY_ID,
        "first_name": "Pedro",
        "middle_name": "Aguilar",
        "last_name": "Reyes",
        "sex": "Male",
        "birthdate": "1954-02-18",
        "civil_status": "Widowed",
        "contact_number": "0906 118 7742",
        "email": None,
        "address": RESIDENT_ADDRESS,
        "household_size": 2,
        "monthly_income": 6200,
        "occupation": "Retired fisherman",
        "residency_status": "VERIFIED",
        "id_document_type": "Senior Citizen ID",
        "id_document_number": "SC-2019-004418",
        "submitted_at": "2026-10-11T07:55:00",
        "reviewed_at": "2026-10-12T09:10:00",
        "review_remark": "Verified with the barangay senior citizen registry.",
    },
    {
        "id": "res-1005",
        "barangay_id": BRGY_ID,
        "first_name": "Pedro",
        "middle_name": "Aguilar",
        "last_name": "Reyes Jr.",
        "sex": "Male",
        "birthdate": "1957-02-18",
        "civil_status": "Married",
        "contact_number": "0917 003 9921",
        "email": None,
        "address": RESIDENT_ADDRESS,
        "household_size": 2,
        "monthly_income": 6100,
        "occupation": "Retired fisherman",
        "residency_status": "PENDING_REVIEW",
        "id_document_type": "PhilSys National ID",
        "id_document_number": "9876-1122-3344",
        "submitted_at": "2026-11-29T16:05:00",
        "reviewed_at": None,
        "review_remark": None,
    },
    {
        "id": "res-1006",
        "barangay_id": BRGY_ID,
        "first_name": "Rosario",
        "middle_name": "Tan",
        "last_name": "Lim",
        "sex": "Female",
        "birthdate": "1962-09-30",
        "civil_status": "Widowed",
        "contact_number": "0920 556 7781",
        "email": "rosario.lim@example.ph",
        "address": RESIDENT_ADDRESS,
        "household_size": 1,
        "monthly_income": 5400,
        "occupation": "Retired vendor",
        "residency_status": "VERIFIED",
        "id_document_type": "Senior Citizen ID",
        "id_document_number": "SC-2020-007720",
        "submitted_at": "2026-09-14T10:00:00",
        "reviewed_at": "2026-09-15T08:40:00",
        "review_remark": "Verified with barangay blotter and senior citizen registry.",
    },
    {
        "id": "res-1007",
        "barangay_id": BRGY_ID,
        "first_name": "Mark Anthony",
        "middle_name": "Sy",
        "last_name": "Dizon",
        "sex": "Male",
        "birthdate": "2003-05-14",
        "civil_status": "Single",
        "contact_number": "0998 334 1102",
        "email": "ma.dizon@example.ph",
        "address": RESIDENT_ADDRESS,
        "household_size": 4,
        "monthly_income": 18000,
        "occupation": "Student / part-time crew",
        "residency_status": "VERIFIED",
        "id_document_type": "Student ID",
        "id_document_number": "NOCET-2022-01884",
        "submitted_at": "2026-08-20T13:20:00",
        "reviewed_at": "2026-08-21T09:00:00",
        "review_remark": "Confirmed with school enrollment record.",
    },
    {
        "id": "res-1008",
        "barangay_id": BRGY_ID,
        "first_name": "Elena Mae",
        "middle_name": "Cruz",
        "last_name": "Garcia",
        "sex": "Female",
        "birthdate": "1993-12-08",
        "civil_status": "Married",
        "contact_number": "0917 665 4432",
        "email": "elena.garcia@example.ph",
        "address": RESIDENT_ADDRESS,
        "household_size": 6,
        "monthly_income": 12600,
        "occupation": "Barangay health worker",
        "residency_status": "PENDING_REVIEW",
        "id_document_type": "PhilSys National ID",
        "id_document_number": "4455-8899-1122",
        "submitted_at": "2026-11-30T08:12:00",
        "reviewed_at": None,
        "review_remark": None,
    },
    {
        "id": "res-1009",
        "barangay_id": BRGY_ID,
        "first_name": "Lourdes",
        "middle_name": "Bautista",
        "last_name": "Magbanua",
        "sex": "Female",
        "birthdate": "1948-06-02",
        "civil_status": "Widowed",
        "contact_number": "0919 442 8870",
        "email": None,
        "address": RESIDENT_ADDRESS,
        "household_size": 3,
        "monthly_income": 4800,
        "occupation": "Homemaker",
        "residency_status": "VERIFIED",
        "id_document_type": "Senior Citizen ID",
        "id_document_number": "SC-2018-003310",
        "submitted_at": "2026-07-09T09:30:00",
        "reviewed_at": "2026-07-10T10:15:00",
        "review_remark": "Verified with the barangay senior citizen masterlist.",
    },
    {
        "id": "res-1010",
        "barangay_id": BRGY_ID,
        "first_name": "Kevin Paul",
        "middle_name": "Aguirre",
        "last_name": "Tingson",
        "sex": "Male",
        "birthdate": "2001-03-19",
        "civil_status": "Single",
        "contact_number": "0927 118 6634",
        "email": "kevin.tingson@example.ph",
        "address": RESIDENT_ADDRESS,
        "household_size": 5,
        "monthly_income": 9600,
        "occupation": "Student / part-time service crew",
        "residency_status": "PENDING_REVIEW",
        "id_document_type": "Student ID",
        "id_document_number": "CHMSU-2023-00917",
        "submitted_at": "2026-12-01T11:05:00",
        "reviewed_at": None,
        "review_remark": None,
    },
    {
        "id": "res-1011",
        "barangay_id": BRGY_ID,
        "first_name": "Nenita",
        "middle_name": "Gonzales",
        "last_name": "Alba",
        "sex": "Female",
        "birthdate": "1975-12-01",
        "civil_status": "Married",
        "contact_number": "0918 556 2201",
        "email": "nenita.alba@example.ph",
        "address": RESIDENT_ADDRESS,
        "household_size": 4,
        "monthly_income": 11200,
        "occupation": "Fish vendor",
        "residency_status": "VERIFIED",
        "id_document_type": "PhilSys National ID",
        "id_document_number": "7781-2244-6690",
        "submitted_at": "2026-10-02T07:45:00",
        "reviewed_at": "2026-10-03T09:20:00",
        "review_remark": "Confirmed with the barangay business and household record.",
    },
    {
        "id": "res-1012",
        "barangay_id": BRGY_ID,
        "first_name": "Ricardo",
        "middle_name": "Mabini",
        "last_name": "Bacalso",
        "sex": "Male",
        "birthdate": "1968-08-25",
        "civil_status": "Married",
        "contact_number": "0906 773 1189",
        "email": None,
        "address": RESIDENT_ADDRESS,
        "household_size": 3,
        "monthly_income": 8700,
        "occupation": "Construction worker",
        "residency_status": "NEEDS_CORRECTION",
        "id_document_type": "Barangay Certificate",
        "id_document_number": "BC-2026-01182",
        "submitted_at": "2026-11-25T15:10:00",
        "reviewed_at": "2026-11-26T08:30:00",
        "review_remark": "Barangay certificate is already expired. Please submit a current copy.",
    },
]

PROGRAMS = [
    {
        "id": "prog-aics",
        "title": "AICS – Assistance to Individuals in Crisis Situation",
        "category": "Medical Assistance",
        "description": "One-time financial assistance for indigent residents facing hospitalization, medical emergencies, or other crisis situations, processed through CSWDO Silay.",
        "aid_amount": 8000,
        "slots": 60,
        "deadline": "2026-12-20",
        "status": "PUBLISHED",
        "kb_status": "CURRENT",
        "rules": [
            ("residency_status", "==", "VERIFIED", "Residency must be verified"),
            ("monthly_income", "<=", "15000", "Monthly income at most ₱15,000"),
        ],
        "documents": [
            ("Barangay Certificate of Indigency", "Barangay Certificate of Indigency"),
            ("Medical Abstract or Hospital Bill", "Medical abstract / hospital bill"),
            ("Valid Government ID", "Valid government ID"),
        ],
    },
    {
        "id": "prog-social-pension",
        "title": "Social Pension for Indigent Senior Citizens",
        "category": "Social Pension",
        "description": "Supplemental monthly pension for indigent senior citizens aged 60 and above who are not receiving any other pension from government or private institutions.",
        "aid_amount": 6000,
        "slots": 80,
        "deadline": "2027-01-15",
        "status": "PUBLISHED",
        "kb_status": "CURRENT",
        "rules": [
            ("age", ">=", "60", "At least 60 years old"),
            ("monthly_income", "<=", "12000", "Monthly income at most ₱12,000"),
        ],
        "documents": [
            ("Senior Citizen ID", "Senior Citizen ID"),
            ("Barangay Residency Certificate", "Barangay residency certificate"),
        ],
    },
    {
        "id": "prog-educational",
        "title": "Educational Financial Assistance for Tertiary Students",
        "category": "Education",
        "description": "Semestral educational assistance for low-income tertiary students residing in Silay City and enrolled in accredited colleges or universities.",
        "aid_amount": 10000,
        "slots": 30,
        "deadline": "2026-12-31",
        "status": "PUBLISHED",
        "kb_status": "STALE",
        "rules": [
            ("age", ">=", "15", "At least 15 years old"),
            ("age", "<=", "24", "At most 24 years old"),
            ("monthly_income", "<=", "20000", "Monthly income at most ₱20,000"),
        ],
        "documents": [
            ("Certificate of Enrollment", "Certificate of enrollment"),
            ("Grades or Transcript", "Latest grades / transcript"),
            ("Valid Government ID", "Valid government ID"),
        ],
    },
    {
        "id": "prog-pwd",
        "title": "PWD Assistive Device & Medical Assistance",
        "category": "Person with Disability",
        "description": "Assistance for persons with disability needing assistive devices, maintenance medicine, therapy, or other disability-related medical support.",
        "aid_amount": 7500,
        "slots": 25,
        "deadline": "2027-02-28",
        "status": "PUBLISHED",
        "kb_status": "CURRENT",
        "rules": [
            ("residency_status", "==", "VERIFIED", "Residency must be verified"),
            ("monthly_income", "<=", "18000", "Monthly income at most ₱18,000"),
        ],
        "documents": [
            ("PWD ID", "PWD identification card"),
            ("Medical Certificate or Prescription", "Medical certificate / prescription"),
            ("Barangay Certificate of Indigency", "Barangay certificate of indigency"),
        ],
    },
    {
        "id": "prog-solo-parent",
        "title": "Solo Parent Welfare Assistance",
        "category": "Family Welfare",
        "description": "Financial and case-management support for solo parents and their children, including referral to the Solo Parents Welfare Act benefits.",
        "aid_amount": 5000,
        "slots": 40,
        "deadline": "2027-01-31",
        "status": "PUBLISHED",
        "kb_status": "CURRENT",
        "rules": [
            ("age", ">=", "18", "At least 18 years old"),
            ("household_size", ">=", "3", "Household with at least 3 members"),
            ("monthly_income", "<=", "15000", "Monthly income at most ₱15,000"),
        ],
        "documents": [
            ("Solo Parent ID or Certification", "Solo Parent ID / certification"),
            ("Barangay Certificate of Residency", "Barangay certificate of residency"),
        ],
    },
    {
        "id": "prog-livelihood",
        "title": "Sustainable Livelihood Program – Kabuhayan Assistance",
        "category": "Livelihood",
        "description": "Starter capital and equipment assistance for eligible micro-enterprise livelihood projects of low-income families.",
        "aid_amount": 15000,
        "slots": 15,
        "deadline": None,
        "status": "DRAFT",
        "kb_status": "INDEXING",
        "rules": [
            ("monthly_income", "<=", "12000", "Monthly income at most ₱12,000"),
            ("occupation", "EXISTS", "", "Occupation must be declared"),
        ],
        "documents": [
            ("Business Plan or Proposal", "Business plan / proposal"),
            ("Barangay Certificate of Indigency", "Barangay certificate of indigency"),
        ],
    },
]

STAFF_REQUESTS = [
    {
        "id": "req-2001",
        "full_name": "Aileen Grace T. Bermudez",
        "email": "aileen.bermudez@qualifil.gov.ph",
        "password": "qualifil123",
        "requested_role": "BARANGAY",
        "position": "Barangay Secretary",
        "barangay_id": BRGY_ID,
        "lgu_id": LGU_ID,
        "note": "Assigned at Barangay Hawaiian Hall. Needs access to the residency queue.",
    },
    {
        "id": "req-2002",
        "full_name": "Rodel B. Santiago",
        "email": "rodel.santiago@qualifil.gov.ph",
        "password": "qualifil123",
        "requested_role": "LGU",
        "position": "Administrative Aide",
        "barangay_id": None,
        "lgu_id": LGU_ID,
        "note": "New CSWDO Silay staff. Needs read access for program monitoring.",
    },
]

SETTINGS = [
    ("portal_name", "Qualifil Operations Portal"),
    ("support_email", "cswdo.silay@qualifil.gov.ph"),
    ("signup_enabled", "1"),
    ("maintenance_mode", "0"),
    ("audit_retention_days", "365"),
    ("barangay_hall", "Barangay Hawaiian Hall, Brgy. Hawaiian, Silay City"),
    ("lgu_office", "CSWDO Silay, Silay City Hall, Negros Occidental"),
    ("data_privacy_officer", "Eduardo S. Villamor"),
]


def _iso(dt: datetime) -> str:
    return dt.replace(microsecond=0).isoformat()


def _days_ago(days: int, hours: int = 0) -> str:
    return _iso(datetime.now() - timedelta(days=days, hours=hours))


def _rule_rows(program: Dict[str, Any]) -> List[Dict[str, Any]]:
    rows = []
    for index, (field, operator, value, label) in enumerate(program["rules"]):
        rows.append(
            {
                "id": f"{program['id']}-rule-{index + 1}",
                "field": field,
                "operator": operator,
                "value": value,
                "label": label,
                "sort_order": index,
            }
        )
    return rows


def build_snapshot(program: Dict[str, Any], resident: Dict[str, Any], documents: List[Dict[str, Any]]) -> Dict[str, Any]:
    results = evaluate_rules(_rule_rows(program), resident_profile(resident))
    return {
        "program": {
            "id": program["id"],
            "title": program["title"],
            "category": program["category"],
            "aid_amount": program["aid_amount"],
        },
        "resident": {
            "id": resident["id"],
            "full_name": f"{resident['first_name']} {resident['last_name']}",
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
        "documents": [
            {"document_type": doc["document_type"], "file_name": doc["file_name"]}
            for doc in documents
        ],
        "frozen_at": _iso(datetime.now()),
    }


def _application_documents(application_id: str, entries: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    docs = []
    for index, entry in enumerate(entries):
        docs.append(
            {
                "id": f"{application_id}-doc-{index + 1}",
                "application_id": application_id,
                "document_type": entry["document_type"],
                "label": entry.get("label", entry["document_type"]),
                "file_name": entry.get("file_name", f"{entry['document_type'].lower().replace(' ', '_')}.pdf"),
                "file_size": entry.get("file_size", "1.8 MB"),
                "uploaded_at": entry.get("uploaded_at", _days_ago(4)),
                "status": entry.get("status", "AUTO_CONSISTENT"),
                "ocr_confidence": entry.get("ocr_confidence", 94),
                "ocr_fields_json": json.dumps(entry.get("ocr_fields", [])),
                "review_remark": entry.get("review_remark"),
                "reviewed_by": entry.get("reviewed_by"),
                "reviewed_at": entry.get("reviewed_at"),
            }
        )
    return docs


def _default_ocr(resident: Dict[str, Any], id_number: str, confidence: int = 94, drift: bool = False) -> List[Dict[str, Any]]:
    name = f"{resident['first_name']} {resident['last_name']}"
    return [
        {"key": "Full Name", "value": name.upper() if not drift else name.upper().replace("REYES", "REYEZ"), "match": not drift},
        {"key": "Birthdate", "value": resident["birthdate"], "match": True},
        {"key": "Address", "value": resident["address"], "match": True},
        {"key": "ID Number", "value": id_number, "match": True},
        {"key": "Confidence", "value": f"{confidence}%", "match": confidence >= 85},
    ]


def seed(force: bool = False) -> None:
    init_db()
    with get_db() as conn:
        existing = conn.execute("SELECT COUNT(*) AS c FROM staff_users").fetchone()["c"]
        if existing and not force:
            admin = conn.execute("SELECT 1 FROM staff_users WHERE role = 'ADMIN' LIMIT 1").fetchone()
            if admin:
                return

        # The audit trail is append-only in normal operation. A demo reset is the
        # single sanctioned exception, so the guard triggers are lifted just for
        # this wipe and restored immediately afterwards.
        conn.execute("DROP TRIGGER IF EXISTS audit_logs_no_update")
        conn.execute("DROP TRIGGER IF EXISTS audit_logs_no_delete")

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
            conn.execute(f"DELETE FROM {table}")

        conn.execute(
            """CREATE TRIGGER IF NOT EXISTS audit_logs_no_update
               BEFORE UPDATE ON audit_logs
               BEGIN
                   SELECT RAISE(ABORT, 'audit_logs are append-only');
               END"""
        )
        conn.execute(
            """CREATE TRIGGER IF NOT EXISTS audit_logs_no_delete
               BEFORE DELETE ON audit_logs
               BEGIN
                   SELECT RAISE(ABORT, 'audit_logs are append-only');
               END"""
        )

        now = _iso(datetime.now())
        conn.execute(
            "INSERT INTO lgus (id, name, short_name, region, created_at) VALUES (?,?,?,?,?)",
            (LGU_ID, "City Social Welfare and Development Office – Silay City", "CSWDO Silay", "Negros Occidental, Western Visayas", now),
        )
        for barangay_id, name, city in BARANGAYS:
            conn.execute(
                "INSERT INTO barangays (id, lgu_id, name, city, created_at) VALUES (?,?,?,?,?)",
                (barangay_id, LGU_ID, name, city, now),
            )

        for staff in STAFF:
            conn.execute(
                """INSERT INTO staff_users
                   (id, email, password, full_name, role, barangay_id, lgu_id, position, is_active, created_at)
                   VALUES (?,?,?,?,?,?,?,?,1,?)""",
                (
                    staff["id"], staff["email"], staff["password"], staff["full_name"], staff["role"],
                    staff["barangay_id"], staff["lgu_id"], staff["position"], now,
                ),
            )

        for request in STAFF_REQUESTS:
            conn.execute(
                """INSERT INTO staff_requests
                   (id, full_name, email, password, requested_role, position, barangay_id, lgu_id,
                    note, status, created_at)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    request["id"], request["full_name"], request["email"], request["password"],
                    request["requested_role"], request["position"], request["barangay_id"],
                    request["lgu_id"], request["note"], "PENDING", _days_ago(3),
                ),
            )

        for key, value in SETTINGS:
            conn.execute(
                "INSERT INTO app_settings (key, value, updated_at, updated_by) VALUES (?,?,?,?)",
                (key, value, now, "Eduardo S. Villamor"),
            )

        for resident in RESIDENTS:
            conn.execute(
                """INSERT INTO residents
                   (id, barangay_id, first_name, middle_name, last_name, sex, birthdate, civil_status,
                    contact_number, email, address, household_size, monthly_income, occupation,
                    residency_status, id_document_type, id_document_number, submitted_at, reviewed_at,
                    review_remark, created_at, updated_at)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    resident["id"], resident["barangay_id"], resident["first_name"], resident["middle_name"],
                    resident["last_name"], resident["sex"], resident["birthdate"], resident["civil_status"],
                    resident["contact_number"], resident["email"], resident["address"],
                    resident["household_size"], resident["monthly_income"], resident["occupation"],
                    resident["residency_status"], resident["id_document_type"], resident["id_document_number"],
                    resident["submitted_at"], resident["reviewed_at"], resident["review_remark"], now, now,
                ),
            )

        conn.execute(
            """INSERT INTO duplicate_flags
               (id, resident_id, matched_resident_id, match_score, reasons_json, status, created_at)
               VALUES (?,?,?,?,?,?,?)""",
            (
                "dup-1005-1004", "res-1005", "res-1004", 88,
                json.dumps([
                    "Same full name (Pedro Aguilar Reyes)",
                    "Same household address (Brgy. Hawaiian, Silay City)",
                    "Birthdates are 3 years apart",
                ]),
                "OPEN", _days_ago(1),
            ),
        )

        program_lookup: Dict[str, Dict[str, Any]] = {}
        for program in PROGRAMS:
            program_lookup[program["id"]] = program
            conn.execute(
                """INSERT INTO programs
                   (id, lgu_id, title, category, description, aid_amount, slots, deadline, status,
                    kb_status, kb_updated_at, created_at, updated_at)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    program["id"], LGU_ID, program["title"], program["category"], program["description"],
                    program["aid_amount"], program["slots"], program["deadline"], program["status"],
                    program["kb_status"], _days_ago(3) if program["kb_status"] == "CURRENT" else None, now, now,
                ),
            )
            for rule in _rule_rows(program):
                conn.execute(
                    "INSERT INTO program_rules (id, program_id, field, operator, value, label, sort_order) VALUES (?,?,?,?,?,?,?)",
                    (rule["id"], program["id"], rule["field"], rule["operator"], rule["value"], rule["label"], rule["sort_order"]),
                )
            for index, (document_type, label) in enumerate(program["documents"]):
                conn.execute(
                    "INSERT INTO program_documents (id, program_id, document_type, label, required, sort_order) VALUES (?,?,?,?,1,?)",
                    (f"{program['id']}-doc-slot-{index + 1}", program["id"], document_type, label, index),
                )

        resident_lookup = {resident["id"]: resident for resident in RESIDENTS}

        applications = [
            {
                "id": "app-8841",
                "reference_no": "QF-2026-8841",
                "program_id": "prog-aics",
                "resident_id": "res-1001",
                "stage": "SUBMITTED",
                "barangay_review": "PENDING",
                "lgu_review": "PENDING",
                "submitted_at": _days_ago(2, 3),
                "documents": [
                    {
                        "document_type": "Barangay Certificate of Indigency",
                        "file_name": "hawaiian_indigency_2026.pdf",
                        "file_size": "842 KB",
                        "status": "AUTO_CONSISTENT",
                        "ocr_confidence": 96,
                    },
                    {
                        "document_type": "Medical Abstract or Hospital Bill",
                        "file_name": "hospital_bill_scan.jpg",
                        "file_size": "3.1 MB",
                        "status": "FLAGGED_FOR_REVIEW",
                        "ocr_confidence": 61,
                        "ocr_fields": [
                            {"key": "Patient Name", "value": "MARIA CLARA SANTOS", "match": True},
                            {"key": "Hospital", "value": "TERESITA L. JALANDONI MEMORIAL HOSPITAL", "match": True},
                            {"key": "Total Amount", "value": "PHP 8,450.00", "match": True},
                            {"key": "Admission Date", "value": "2026-11-1B", "match": False},
                            {"key": "Confidence", "value": "61%", "match": False},
                        ],
                    },
                    {
                        "document_type": "Valid Government ID",
                        "file_name": "philsys_maria_santos.png",
                        "file_size": "1.4 MB",
                        "status": "AUTO_CONSISTENT",
                        "ocr_confidence": 93,
                    },
                ],
            },
            {
                "id": "app-7120",
                "reference_no": "QF-2026-7120",
                "program_id": "prog-educational",
                "resident_id": "res-1007",
                "stage": "BRGY_CLEARED",
                "barangay_review": "CLEARED",
                "lgu_review": "PENDING",
                "submitted_at": _days_ago(6, 2),
                "documents": [
                    {"document_type": "Certificate of Enrollment", "file_name": "enrollment_2nd_sem.pdf", "file_size": "1.1 MB", "status": "BRGY_VERIFIED", "ocr_confidence": 95, "reviewed_by": "Maria Fe D. Salazar", "reviewed_at": _days_ago(5)},
                    {"document_type": "Grades or Transcript", "file_name": "grades_2026.pdf", "file_size": "2.0 MB", "status": "BRGY_VERIFIED", "ocr_confidence": 92, "reviewed_by": "Maria Fe D. Salazar", "reviewed_at": _days_ago(5)},
                    {"document_type": "Valid Government ID", "file_name": "student_id.jpg", "file_size": "920 KB", "status": "BRGY_VERIFIED", "ocr_confidence": 90, "reviewed_by": "Maria Fe D. Salazar", "reviewed_at": _days_ago(5)},
                ],
            },
            {
                "id": "app-9012",
                "reference_no": "QF-2026-9012",
                "program_id": "prog-social-pension",
                "resident_id": "res-1004",
                "stage": "ESCALATED",
                "barangay_review": "ESCALATED",
                "lgu_review": "PENDING",
                "submitted_at": _days_ago(8, 4),
                "documents": [
                    {
                        "document_type": "Senior Citizen ID",
                        "file_name": "senior_id_reyes.jpg",
                        "file_size": "2.6 MB",
                        "status": "ESCALATED",
                        "ocr_confidence": 72,
                        "review_remark": "ID number does not match the barangay senior registry; surname spelling differs.",
                        "reviewed_by": "Maria Fe D. Salazar",
                        "reviewed_at": _days_ago(6),
                    },
                    {"document_type": "Barangay Residency Certificate", "file_name": "residency_reyes.pdf", "file_size": "640 KB", "status": "BRGY_VERIFIED", "ocr_confidence": 97, "reviewed_by": "Maria Fe D. Salazar", "reviewed_at": _days_ago(6)},
                ],
            },
            {
                "id": "app-6234",
                "reference_no": "QF-2026-6234",
                "program_id": "prog-aics",
                "resident_id": "res-1006",
                "stage": "LGU_SELECTED",
                "barangay_review": "CLEARED",
                "lgu_review": "VERIFIED",
                "submitted_at": _days_ago(12, 5),
                "selection_remark": "Selected for medical assistance; documents complete.",
                "documents": [
                    {"document_type": "Barangay Certificate of Indigency", "file_name": "hawaiian_indigency_lim.pdf", "file_size": "730 KB", "status": "BRGY_VERIFIED", "ocr_confidence": 96, "reviewed_by": "Maria Fe D. Salazar", "reviewed_at": _days_ago(11)},
                    {"document_type": "Medical Abstract or Hospital Bill", "file_name": "medical_abstract_lim.pdf", "file_size": "1.9 MB", "status": "LGU_VERIFIED", "ocr_confidence": 91, "reviewed_by": "Jonathan P. Mercado", "reviewed_at": _days_ago(9)},
                    {"document_type": "Valid Government ID", "file_name": "senior_id_lim.jpg", "file_size": "1.2 MB", "status": "BRGY_VERIFIED", "ocr_confidence": 94, "reviewed_by": "Maria Fe D. Salazar", "reviewed_at": _days_ago(11)},
                ],
            },
            {
                "id": "app-5578",
                "reference_no": "QF-2026-5578",
                "program_id": "prog-social-pension",
                "resident_id": "res-1006",
                "stage": "DISTRIBUTED",
                "barangay_review": "CLEARED",
                "lgu_review": "VERIFIED",
                "submitted_at": _days_ago(24, 1),
                "selection_remark": "Selected for the Q4 social pension payout.",
                "documents": [
                    {"document_type": "Senior Citizen ID", "file_name": "senior_id_lim.jpg", "file_size": "1.2 MB", "status": "LGU_VERIFIED", "ocr_confidence": 94, "reviewed_by": "Jonathan P. Mercado", "reviewed_at": _days_ago(22)},
                    {"document_type": "Barangay Residency Certificate", "file_name": "residency_lim.pdf", "file_size": "590 KB", "status": "LGU_VERIFIED", "ocr_confidence": 97, "reviewed_by": "Jonathan P. Mercado", "reviewed_at": _days_ago(22)},
                ],
            },
            {
                "id": "app-3390",
                "reference_no": "QF-2026-3390",
                "program_id": "prog-educational",
                "resident_id": "res-1008",
                "stage": "SUBMITTED",
                "barangay_review": "PENDING",
                "lgu_review": "PENDING",
                "submitted_at": _days_ago(1, 6),
                "documents": [
                    {"document_type": "Certificate of Enrollment", "file_name": "enrollment_garcia.pdf", "file_size": "1.3 MB", "status": "AUTO_CONSISTENT", "ocr_confidence": 93},
                    {"document_type": "Grades or Transcript", "file_name": "grades_garcia.pdf", "file_size": "2.2 MB", "status": "FLAGGED_FOR_REVIEW", "ocr_confidence": 68},
                    {"document_type": "Valid Government ID", "file_name": "philsys_garcia.png", "file_size": "1.0 MB", "status": "AUTO_CONSISTENT", "ocr_confidence": 95},
                ],
            },
            {
                "id": "app-4471",
                "reference_no": "QF-2026-4471",
                "program_id": "prog-pwd",
                "resident_id": "res-1011",
                "stage": "SUBMITTED",
                "barangay_review": "PENDING",
                "lgu_review": "PENDING",
                "submitted_at": _days_ago(3, 8),
                "documents": [
                    {"document_type": "PWD ID", "file_name": "pwd_id_alba.jpg", "file_size": "1.1 MB", "status": "AUTO_CONSISTENT", "ocr_confidence": 90},
                    {"document_type": "Medical Certificate or Prescription", "file_name": "medical_cert_alba.pdf", "file_size": "780 KB", "status": "AUTO_CONSISTENT", "ocr_confidence": 94},
                    {"document_type": "Barangay Certificate of Indigency", "file_name": "hawaiian_indigency_alba.pdf", "file_size": "842 KB", "status": "AUTO_CONSISTENT", "ocr_confidence": 96},
                ],
            },
            {
                "id": "app-5002",
                "reference_no": "QF-2026-5002",
                "program_id": "prog-solo-parent",
                "resident_id": "res-1010",
                "stage": "SUBMITTED",
                "barangay_review": "PENDING",
                "lgu_review": "PENDING",
                "submitted_at": _days_ago(4, 2),
                "documents": [
                    {"document_type": "Solo Parent ID or Certification", "file_name": "solo_parent_tingson.pdf", "file_size": "660 KB", "status": "AUTO_CONSISTENT", "ocr_confidence": 95},
                    {"document_type": "Barangay Certificate of Residency", "file_name": "residency_tingson.pdf", "file_size": "540 KB", "status": "AUTO_CONSISTENT", "ocr_confidence": 97},
                ],
            },
            {
                "id": "app-5100",
                "reference_no": "QF-2026-5100",
                "program_id": "prog-pwd",
                "resident_id": "res-1009",
                "stage": "BRGY_CLEARED",
                "barangay_review": "CLEARED",
                "lgu_review": "PENDING",
                "submitted_at": _days_ago(9, 3),
                "documents": [
                    {"document_type": "PWD ID", "file_name": "pwd_id_magbanua.jpg", "file_size": "1.0 MB", "status": "BRGY_VERIFIED", "ocr_confidence": 93, "reviewed_by": "Maria Fe D. Salazar", "reviewed_at": _days_ago(8)},
                    {"document_type": "Medical Certificate or Prescription", "file_name": "medical_cert_magbanua.pdf", "file_size": "710 KB", "status": "BRGY_VERIFIED", "ocr_confidence": 91, "reviewed_by": "Maria Fe D. Salazar", "reviewed_at": _days_ago(8)},
                    {"document_type": "Barangay Certificate of Indigency", "file_name": "hawaiian_indigency_magbanua.pdf", "file_size": "842 KB", "status": "BRGY_VERIFIED", "ocr_confidence": 96, "reviewed_by": "Maria Fe D. Salazar", "reviewed_at": _days_ago(8)},
                ],
            },
        ]

        for application in applications:
            resident = resident_lookup[application["resident_id"]]
            program = program_lookup[application["program_id"]]
            docs = _application_documents(application["id"], application["documents"])
            snapshot = build_snapshot(program, resident, application["documents"])
            conn.execute(
                """INSERT INTO applications
                   (id, reference_no, program_id, resident_id, barangay_id, stage, barangay_review,
                    lgu_review, version, snapshot_json, submitted_at, updated_at, selection_remark)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    application["id"], application["reference_no"], application["program_id"],
                    application["resident_id"], resident["barangay_id"], application["stage"],
                    application["barangay_review"], application["lgu_review"], 1,
                    json.dumps(snapshot), application["submitted_at"], application["submitted_at"],
                    application.get("selection_remark"),
                ),
            )
            for doc in docs:
                conn.execute(
                    """INSERT INTO application_documents
                       (id, application_id, document_type, label, file_name, file_size, uploaded_at,
                        status, ocr_confidence, ocr_fields_json, review_remark, reviewed_by, reviewed_at)
                       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                    (
                        doc["id"], doc["application_id"], doc["document_type"], doc["label"],
                        doc["file_name"], doc["file_size"], doc["uploaded_at"], doc["status"],
                        doc["ocr_confidence"], doc["ocr_fields_json"], doc["review_remark"],
                        doc["reviewed_by"], doc["reviewed_at"],
                    ),
                )
            for channel in ("RESIDENT_BRGY", "BRGY_LGU"):
                thread_id = f"{application['id']}-{channel.lower()}"
                conn.execute(
                    "INSERT INTO case_threads (id, application_id, channel, created_at) VALUES (?,?,?,?)",
                    (thread_id, application["id"], channel, application["submitted_at"]),
                )

        messages = [
            ("app-8841-resident_brgy", "Maria Clara Santos", "RESIDENT", "Maayong aga po. Nais ko lang i-follow up ang medical assistance ko. Salamat po.", "hil", _days_ago(2, 1)),
            ("app-8841-resident_brgy", "Maria Fe D. Salazar", "BARANGAY", "Good morning, Ma'am Maria. Your hospital bill scan is a bit blurry. Could you resubmit a clearer photo?", "en", _days_ago(1, 4)),
            ("app-8841-brgy_lgu", "Maria Fe D. Salazar", "BARANGAY", "Escalating the hospital bill OCR discrepancy to CSWDO for guidance on the admission date field.", "en", _days_ago(1, 2)),
            ("app-9012-brgy_lgu", "Maria Fe D. Salazar", "BARANGAY", "Senior ID surname spelling differs from our registry. Escalating for LGU adjudication.", "en", _days_ago(6)),
            ("app-9012-brgy_lgu", "Jonathan P. Mercado", "LGU", "Received. We will cross-check with the OSCA Silay masterlist before adjudicating.", "en", _days_ago(5)),
            ("app-6234-brgy_lgu", "Jonathan P. Mercado", "LGU", "Documents verified. Resident is now selected for the AICS medical assistance payout.", "en", _days_ago(9)),
            ("app-7120-brgy_lgu", "Maria Fe D. Salazar", "BARANGAY", "All three documents verified on our end. Application is ready for LGU review.", "en", _days_ago(5)),
        ]
        for thread_id, sender, role, body, language, created_at in messages:
            conn.execute(
                "INSERT INTO case_messages (id, thread_id, sender_name, sender_role, body, language, created_at) VALUES (?,?,?,?,?,?,?)",
                (f"msg-{uuid.uuid4().hex[:10]}", thread_id, sender, role, body, language, created_at),
            )

        conn.execute(
            """INSERT INTO distributions
               (id, application_id, program_id, resident_id, amount, method, reference, distributed_at, recorded_by)
               VALUES (?,?,?,?,?,?,?,?,?)""",
            (
                "dist-0142", "app-5578", "prog-social-pension", "res-1006", 6000, "Cash payout",
                "PAY-2026-0142", _days_ago(18), "Jonathan P. Mercado",
            ),
        )

        audit_entries = [
            ("Maria Fe D. Salazar", "BARANGAY", "RESIDENCY_APPROVED", "RESIDENT", "res-1001", "PENDING_REVIEW", "VERIFIED", "Identity confirmed against the barangay household record.", _days_ago(20)),
            ("Maria Fe D. Salazar", "BARANGAY", "DOCUMENT_ESCALATED", "DOCUMENT", "app-9012-doc-1", "FLAGGED_FOR_REVIEW", "ESCALATED", "ID number does not match the barangay senior registry.", _days_ago(6)),
            ("Maria Fe D. Salazar", "BARANGAY", "APPLICATION_CLEARED", "APPLICATION", "app-7120", "PENDING", "CLEARED", "All documents verified.", _days_ago(5)),
            ("Jonathan P. Mercado", "LGU", "APPLICANT_SELECTED", "APPLICATION", "app-6234", "BRGY_CLEARED", "LGU_SELECTED", "Selected for medical assistance; documents complete.", _days_ago(9)),
            ("Jonathan P. Mercado", "LGU", "DISTRIBUTION_RECORDED", "DISTRIBUTION", "dist-0142", "LGU_SELECTED", "DISTRIBUTED", "Cash payout released at the CSWDO Silay office.", _days_ago(18)),
            ("Eduardo S. Villamor", "ADMIN", "STAFF_ACCOUNT_CREATED", "STAFF", "staff-brgy-hawaiian", None, "ACTIVE", "Provisioned the Barangay Hawaiian treasurer account.", _days_ago(30)),
        ]
        for actor, role, action, entity_type, entity_id, previous, new, remark, created_at in audit_entries:
            conn.execute(
                """INSERT INTO audit_logs
                   (id, actor_name, role, action, entity_type, entity_id, previous_state, new_state, remark, created_at)
                   VALUES (?,?,?,?,?,?,?,?,?,?)""",
                (f"aud-{uuid.uuid4().hex[:10]}", actor, role, action, entity_type, entity_id, previous, new, remark, created_at),
            )


if __name__ == "__main__":
    seed()
    print("Seeded Qualifil Web demo database.")
