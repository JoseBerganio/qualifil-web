"""Idempotent realistic seed data for the Qualifil Web demo backend.

LGU: CSWDO (Iloilo City)  |  Barangays: Cabug and Jaro Proper
"""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timedelta
from typing import Any, Dict, List

from database import get_db, init_db
from rules import evaluate_rules, resident_profile, summarize

LGU_ID = "lgu-cswdo"
BARANGAYS = [
    ("brgy-cabug", "Brgy. Cabug", "Iloilo City"),
    ("brgy-jaro", "Brgy. Jaro Proper", "Iloilo City"),
]

STAFF = [
    {
        "id": "staff-brgy-cabug",
        "email": "brgy.cabug@qualifil.gov.ph",
        "password": "qualifil123",
        "full_name": "Marisol F. Aragon",
        "role": "BARANGAY",
        "barangay_id": "brgy-cabug",
        "lgu_id": LGU_ID,
        "position": "Barangay Social Welfare Aide",
    },
    {
        "id": "staff-brgy-jaro",
        "email": "brgy.jaro@qualifil.gov.ph",
        "password": "qualifil123",
        "full_name": "Danilo P. Escobar",
        "role": "BARANGAY",
        "barangay_id": "brgy-jaro",
        "lgu_id": LGU_ID,
        "position": "Barangay Records Officer",
    },
    {
        "id": "staff-lgu-cswdo",
        "email": "lgu.cswdo@qualifil.gov.ph",
        "password": "qualifil123",
        "full_name": "Carmela R. Suarez",
        "role": "LGU",
        "barangay_id": None,
        "lgu_id": LGU_ID,
        "position": "Programs & Beneficiary Officer",
    },
]

RESIDENTS = [
    {
        "id": "res-1001",
        "barangay_id": "brgy-cabug",
        "first_name": "Maria Clara",
        "middle_name": "Bautista",
        "last_name": "Santos",
        "sex": "Female",
        "birthdate": "1979-04-12",
        "civil_status": "Married",
        "contact_number": "0917 482 1130",
        "email": "maria.santos@example.ph",
        "address": "12 Rizal Street, Purok 3, Brgy. Cabug",
        "household_size": 4,
        "monthly_income": 9800,
        "occupation": "Sari-sari store owner",
        "residency_status": "VERIFIED",
        "id_document_type": "PhilSys National ID",
        "id_document_number": "1234-5678-9012",
        "submitted_at": "2026-11-02T08:20:00",
        "reviewed_at": "2026-11-03T10:05:00",
        "review_remark": "Identity confirmed against barangay household record.",
    },
    {
        "id": "res-1002",
        "barangay_id": "brgy-cabug",
        "first_name": "Juan Miguel",
        "middle_name": "Torres",
        "last_name": "Dela Cruz",
        "sex": "Male",
        "birthdate": "1996-11-03",
        "civil_status": "Single",
        "contact_number": "0995 220 4418",
        "email": "jm.delacruz@example.ph",
        "address": "48 Mabini Street, Purok 1, Brgy. Cabug",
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
        "barangay_id": "brgy-cabug",
        "first_name": "Ana Liza",
        "middle_name": "Reyes",
        "last_name": "Villanueva",
        "sex": "Female",
        "birthdate": "1988-07-21",
        "civil_status": "Single",
        "contact_number": "0918 774 0021",
        "email": "analiza.v@example.ph",
        "address": "7 Bonifacio Extension, Purok 5, Brgy. Cabug",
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
        "barangay_id": "brgy-cabug",
        "first_name": "Pedro",
        "middle_name": "Aguilar",
        "last_name": "Reyes",
        "sex": "Male",
        "birthdate": "1954-02-18",
        "civil_status": "Widowed",
        "contact_number": "0906 118 7742",
        "email": None,
        "address": "23 Luna Street, Purok 2, Brgy. Cabug",
        "household_size": 2,
        "monthly_income": 6200,
        "occupation": "Retired fisherman",
        "residency_status": "VERIFIED",
        "id_document_type": "Senior Citizen ID",
        "id_document_number": "SC-2019-004418",
        "submitted_at": "2026-10-11T07:55:00",
        "reviewed_at": "2026-10-12T09:10:00",
        "review_remark": "Verified with senior citizen registry.",
    },
    {
        "id": "res-1005",
        "barangay_id": "brgy-cabug",
        "first_name": "Pedro",
        "middle_name": "Aguilar",
        "last_name": "Reyes Jr.",
        "sex": "Male",
        "birthdate": "1957-02-18",
        "civil_status": "Married",
        "contact_number": "0917 003 9921",
        "email": None,
        "address": "23 Luna Street, Purok 2, Brgy. Cabug",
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
        "barangay_id": "brgy-jaro",
        "first_name": "Rosario",
        "middle_name": "Tan",
        "last_name": "Lim",
        "sex": "Female",
        "birthdate": "1962-09-30",
        "civil_status": "Widowed",
        "contact_number": "0920 556 7781",
        "email": "rosario.lim@example.ph",
        "address": "88 E. Lopez Street, Brgy. Jaro Proper",
        "household_size": 1,
        "monthly_income": 5400,
        "occupation": "Retired vendor",
        "residency_status": "VERIFIED",
        "id_document_type": "Senior Citizen ID",
        "id_document_number": "SC-2020-007720",
        "submitted_at": "2026-09-14T10:00:00",
        "reviewed_at": "2026-09-15T08:40:00",
        "review_remark": "Verified with barangay blotter and senior registry.",
    },
    {
        "id": "res-1007",
        "barangay_id": "brgy-jaro",
        "first_name": "Mark Anthony",
        "middle_name": "Sy",
        "last_name": "Dizon",
        "sex": "Male",
        "birthdate": "2003-05-14",
        "civil_status": "Single",
        "contact_number": "0998 334 1102",
        "email": "ma.dizon@example.ph",
        "address": "5 Fajardo Street, Brgy. Jaro Proper",
        "household_size": 4,
        "monthly_income": 18000,
        "occupation": "Student / part-time crew",
        "residency_status": "VERIFIED",
        "id_document_type": "Student ID",
        "id_document_number": "ISAT-U-2022-01884",
        "submitted_at": "2026-08-20T13:20:00",
        "reviewed_at": "2026-08-21T09:00:00",
        "review_remark": "Confirmed with school enrollment record.",
    },
    {
        "id": "res-1008",
        "barangay_id": "brgy-jaro",
        "first_name": "Elena Mae",
        "middle_name": "Cruz",
        "last_name": "Garcia",
        "sex": "Female",
        "birthdate": "1993-12-08",
        "civil_status": "Married",
        "contact_number": "0917 665 4432",
        "email": "elena.garcia@example.ph",
        "address": "31 Benedicto Avenue, Brgy. Jaro Proper",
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
]

PROGRAMS = [
    {
        "id": "prog-aics",
        "title": "AICS Medical & Hospitalization Aid",
        "category": "Medical Assistance",
        "description": "One-time financial assistance for indigent residents facing hospitalization or emergency medical costs.",
        "aid_amount": 8000,
        "slots": 40,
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
        "id": "prog-tes",
        "title": "Tertiary Educational Subsidy",
        "category": "Education",
        "description": "Semestral subsidy for low-income tertiary students enrolled in accredited Iloilo schools.",
        "aid_amount": 12000,
        "slots": 25,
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
        "id": "prog-senior",
        "title": "Senior Citizen Social Pension Plus",
        "category": "Social Pension",
        "description": "Supplemental monthly pension for indigent senior citizens aged 60 and above.",
        "aid_amount": 6000,
        "slots": 60,
        "deadline": "2027-01-15",
        "status": "PUBLISHED",
        "kb_status": "CURRENT",
        "rules": [("age", ">=", "60", "At least 60 years old")],
        "documents": [
            ("Senior Citizen ID", "Senior citizen ID"),
            ("Barangay Residency Certificate", "Barangay residency certificate"),
        ],
    },
    {
        "id": "prog-livelihood",
        "title": "Micro-Enterprise Livelihood Starter Kit",
        "category": "Livelihood",
        "description": "Starter capital and equipment kit for residents launching a micro-enterprise.",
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
            "staff_users",
            "barangays",
            "lgus",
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
            (LGU_ID, "City Social Welfare & Development Office", "CSWDO", "Western Visayas", now),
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
                    "Same household address (23 Luna Street, Purok 2)",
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
                        "file_name": "cabug_indigency_2026.pdf",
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
                            {"key": "Hospital", "value": "WEST VISAYAS STATE HOSPITAL", "match": True},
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
                "program_id": "prog-tes",
                "resident_id": "res-1007",
                "stage": "BRGY_CLEARED",
                "barangay_review": "CLEARED",
                "lgu_review": "PENDING",
                "submitted_at": _days_ago(6, 2),
                "documents": [
                    {"document_type": "Certificate of Enrollment", "file_name": "enrollment_2nd_sem.pdf", "file_size": "1.1 MB", "status": "BRGY_VERIFIED", "ocr_confidence": 95, "reviewed_by": "Marisol F. Aragon", "reviewed_at": _days_ago(5)},
                    {"document_type": "Grades or Transcript", "file_name": "grades_2026.pdf", "file_size": "2.0 MB", "status": "BRGY_VERIFIED", "ocr_confidence": 92, "reviewed_by": "Marisol F. Aragon", "reviewed_at": _days_ago(5)},
                    {"document_type": "Valid Government ID", "file_name": "student_id.jpg", "file_size": "920 KB", "status": "BRGY_VERIFIED", "ocr_confidence": 90, "reviewed_by": "Marisol F. Aragon", "reviewed_at": _days_ago(5)},
                ],
            },
            {
                "id": "app-9012",
                "reference_no": "QF-2026-9012",
                "program_id": "prog-senior",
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
                        "reviewed_by": "Marisol F. Aragon",
                        "reviewed_at": _days_ago(6),
                    },
                    {"document_type": "Barangay Residency Certificate", "file_name": "residency_reyes.pdf", "file_size": "640 KB", "status": "BRGY_VERIFIED", "ocr_confidence": 97, "reviewed_by": "Marisol F. Aragon", "reviewed_at": _days_ago(6)},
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
                    {"document_type": "Barangay Certificate of Indigency", "file_name": "jaro_indigency_lim.pdf", "file_size": "730 KB", "status": "BRGY_VERIFIED", "ocr_confidence": 96, "reviewed_by": "Danilo P. Escobar", "reviewed_at": _days_ago(11)},
                    {"document_type": "Medical Abstract or Hospital Bill", "file_name": "medical_abstract_lim.pdf", "file_size": "1.9 MB", "status": "LGU_VERIFIED", "ocr_confidence": 91, "reviewed_by": "Carmela R. Suarez", "reviewed_at": _days_ago(9)},
                    {"document_type": "Valid Government ID", "file_name": "senior_id_lim.jpg", "file_size": "1.2 MB", "status": "BRGY_VERIFIED", "ocr_confidence": 94, "reviewed_by": "Danilo P. Escobar", "reviewed_at": _days_ago(11)},
                ],
            },
            {
                "id": "app-5578",
                "reference_no": "QF-2026-5578",
                "program_id": "prog-senior",
                "resident_id": "res-1006",
                "stage": "DISTRIBUTED",
                "barangay_review": "CLEARED",
                "lgu_review": "VERIFIED",
                "submitted_at": _days_ago(24, 1),
                "selection_remark": "Selected for the Q4 social pension payout.",
                "documents": [
                    {"document_type": "Senior Citizen ID", "file_name": "senior_id_lim.jpg", "file_size": "1.2 MB", "status": "LGU_VERIFIED", "ocr_confidence": 94, "reviewed_by": "Carmela R. Suarez", "reviewed_at": _days_ago(22)},
                    {"document_type": "Barangay Residency Certificate", "file_name": "residency_lim.pdf", "file_size": "590 KB", "status": "LGU_VERIFIED", "ocr_confidence": 97, "reviewed_by": "Carmela R. Suarez", "reviewed_at": _days_ago(22)},
                ],
            },
            {
                "id": "app-3390",
                "reference_no": "QF-2026-3390",
                "program_id": "prog-tes",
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
                "program_id": "prog-livelihood",
                "resident_id": "res-1001",
                "stage": "SUBMITTED",
                "barangay_review": "PENDING",
                "lgu_review": "PENDING",
                "submitted_at": _days_ago(3, 8),
                "documents": [
                    {"document_type": "Business Plan or Proposal", "file_name": "sari_sari_plan.pdf", "file_size": "1.6 MB", "status": "AUTO_CONSISTENT", "ocr_confidence": 90},
                    {"document_type": "Barangay Certificate of Indigency", "file_name": "cabug_indigency_2026.pdf", "file_size": "842 KB", "status": "AUTO_CONSISTENT", "ocr_confidence": 96},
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
            ("app-8841-resident_brgy", "Maria Clara Santos", "RESIDENT", "Good morning po. Nais ko lang i-follow up ang medical assistance ko. Salamat po.", "tl", _days_ago(2, 1)),
            ("app-8841-resident_brgy", "Marisol F. Aragon", "BARANGAY", "Good morning, Ma'am Maria. Your hospital bill scan is a bit blurry. Could you resubmit a clearer photo?", "en", _days_ago(1, 4)),
            ("app-8841-brgy_lgu", "Marisol F. Aragon", "BARANGAY", "Escalating the hospital bill OCR discrepancy to CSWDO for guidance on the admission date field.", "en", _days_ago(1, 2)),
            ("app-9012-brgy_lgu", "Marisol F. Aragon", "BARANGAY", "Senior ID surname spelling differs from our registry. Escalating for LGU adjudication.", "en", _days_ago(6)),
            ("app-9012-brgy_lgu", "Carmela R. Suarez", "LGU", "Received. We will cross-check with the OSCA masterlist before adjudicating.", "en", _days_ago(5)),
            ("app-6234-brgy_lgu", "Carmela R. Suarez", "LGU", "Documents verified. Resident is now selected for the AICS medical assistance payout.", "en", _days_ago(9)),
            ("app-7120-brgy_lgu", "Danilo P. Escobar", "BARANGAY", "All three documents verified on our end. Application is ready for LGU review.", "en", _days_ago(5)),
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
                "dist-0142", "app-5578", "prog-senior", "res-1006", 6000, "Cash payout",
                "PAY-2026-0142", _days_ago(18), "Carmela R. Suarez",
            ),
        )

        audit_entries = [
            ("Marisol F. Aragon", "BARANGAY", "RESIDENCY_APPROVED", "RESIDENT", "res-1001", "PENDING_REVIEW", "VERIFIED", "Identity confirmed against barangay household record.", _days_ago(20)),
            ("Marisol F. Aragon", "BARANGAY", "DOCUMENT_ESCALATED", "DOCUMENT", "app-9012-doc-1", "FLAGGED_FOR_REVIEW", "ESCALATED", "ID number does not match the barangay senior registry.", _days_ago(6)),
            ("Danilo P. Escobar", "BARANGAY", "APPLICATION_CLEARED", "APPLICATION", "app-7120", "PENDING", "CLEARED", "All documents verified.", _days_ago(5)),
            ("Carmela R. Suarez", "LGU", "APPLICANT_SELECTED", "APPLICATION", "app-6234", "BRGY_CLEARED", "LGU_SELECTED", "Selected for medical assistance; documents complete.", _days_ago(9)),
            ("Carmela R. Suarez", "LGU", "DISTRIBUTION_RECORDED", "DISTRIBUTION", "dist-0142", "LGU_SELECTED", "DISTRIBUTED", "Cash payout released at CSWDO office.", _days_ago(18)),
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
