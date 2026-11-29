# qualifil-web: Implementation Roadmap

One modular React app with role-gated routes. Business rules and permissions come from the backend. Backend contracts: `qualifil-backend/docs/`.

| Sprint | Theme | Depends on backend |
|---|---|---|
| v0.1.0 | Role-gated shell and core queues (unstyled) | v0.1.0 |
| v0.2.0 | Rule builder, duplicate resolution, exports | v0.2.0 |
| v0.3.0 | Document verification workbench | v0.3.0 |
| v0.4.0 | Knowledge-base controls and messaging | v0.4.0 |
| v0.5.0 | Dashboards, audit viewer, usability | v0.5.0 |

## v0.1.0: Role-gated shell and core queues

**Tasks**
- React + Vite + TypeScript, Tailwind + shadcn/ui **defaults only** (no custom design until v0.5). `BarangayLayout`, `LguLayout`, `SuperadminLayout`; generated API client; token handling.
- **Barangay:** pending residency queue, resident detail with ID image, **Approve / Reject / Request Correction**. The Barangay applications list becomes read-only. The LGU Select button only shows a generic 409 message. Re-add the full guard UI in web v0.2.0.
- **LGU:** program create and edit. Applicant table showing the barangay review state. **Select / Not select** buttons that surface the backend's `409` reason when the guard blocks. Distribution recording form. Stale-version `409` shows a "record changed, reload" message.
- **Superadmin:** LGU and barangay account provisioning only.

**Exit criteria**
- A barangay user sees only barangay navigation; `/lgu/*` shows a 403 page.
- An application appears for both barangay and LGU after submission.
- The LGU cannot select until the barangay clears it, and the screen explains why.
- LGU staff complete create program, review, select, record distribution.

## v0.2.0: Rule builder, duplicates, exports

- Rule builder: conditions (field, operator, value) and document checklist per program.
- Test a program against a resident profile from the builder.
- Duplicate comparison view (side by side): confirm distinct, merge, or reject.
- Applicant table with filters (met count, verification status) and CSV/PDF export.

**Exit criteria**
- A multi-rule program is created with form controls only and tested immediately.
- Exported summaries match the stored submission snapshots.

## v0.3.0: Document verification workbench

- Split-pane viewer: image with zoom and rotate; extracted fields, confidence, and consistency diff.
- Actions: Verify, Request Replacement (remark required), Escalate to LGU.
- LGU queue of escalated documents.
- **Informal usability session** with one or two staff on the low-fi screens.

**Exit criteria**
- A flagged document is resolved or escalated in three clicks or fewer.
- A replacement request shows its remark on the resident's app immediately.

## v0.4.0: Knowledge base and messaging

- Index status indicator and publish / re-index control in the program manager.
- Case messaging drawer on resident and application detail views, supporting barangay↔resident and barangay <-> LGU threads.

**Exit criteria**
- A published or updated program becomes discoverable on mobile without backend intervention.
- Messages show sender role, timestamp, and case reference.

## v0.5.0: Dashboards, audit, usability

- Role-specific overview cards from the dashboard endpoints.
- Filterable audit viewer (LGU scope; superadmin sees redacted technical metadata).
- Pagination, keyboard navigation, print-friendly applicant summaries.
- Formal usability evaluation with the chosen instrument (decide in v0.3, for example SUS).

**Exit criteria**
- Dashboard counts match database records.
- Pilot staff complete review, selection, and distribution without developer help.