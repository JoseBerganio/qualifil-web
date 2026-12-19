# Qualifil Web Portal — Implementation Plan (`IMPLEMENTATION_PLANS.md`)

**Project:** `qualifil-web` (Barangay & LGU Operational Portal + Simple Local Backend)  
**Target Runtime:** Expo Web (`npx expo start --web`) with Responsive Desktop & Mobile Browser UI + Local FastAPI/SQLite Backend (`server/`)  
**Objective:** Deliver a complete, stateful, end-to-end operational portal enabling seamless switching between **Barangay (`BARANGAY`)** and **LGU (`LGU`)** roles across all 5 lifecycle phases, with responsive layouts for both desktop monitors and mobile browsers.

---

## 1. End-to-End Operational Flows

This implementation connects Barangay and LGU workflows through a shared SQLite-backed REST API (`server/main.py`) with zero dead ends:

1. **Flow 1 — Staff Authentication, Sign Up & Instant ADMIN ↔ BRGY ↔ LGU Role Switching:**
   - `/login` renders the circular official logo mark (`assets/logo.png`), credential inputs, and 1-click demo role launchers (`System Administrator`, `Brgy. Hawaiian Treasurer`, `CSWDO Silay Personnel`), plus a link to `/signup`.
   - `/signup` submits a pending access request (`POST /api/v1/auth/signup`); the Admin approves or declines it from `/admin/personnel` before the account can sign in (`403 PENDING_APPROVAL` until then).
   - Once authenticated, `TopUtilityBar` (desktop/tablet) and `MobileTopHeader` (mobile browser) expose the persistent **Role Switcher Pill**, calling `POST /api/v1/auth/switch-role` to swap active role/scope while preserving all database mutations.
   - Unauthorized routes (e.g., `BARANGAY` visiting `/lgu/*` or `/admin/*`) render `UnauthorizedScreen` (`/403`).
2. **Flow 2 — Barangay Residency Verification & Duplicate Resolution:**
   - Barangay staff open `/brgy/residents`, filter by `PENDING_REVIEW`, `NEEDS_CORRECTION`, `VERIFIED`, `REJECTED`, or `DUPLICATE_FLAGGED`, and inspect `/brgy/residents/:id`.
   - Side-by-side (desktop) or tabbed (mobile) duplicate comparison resolves `DuplicateFlag` alerts without auto-blocking residents.
   - Approving (`VERIFIED`) or requesting correction (`NEEDS_CORRECTION` with remark) updates the resident record and writes an `AuditLog` entry.
3. **Flow 3 — Barangay Document OCR Review, Clearance & Escalation:**
   - Barangay staff open `/brgy/applications` → `/brgy/applications/:id` (`QF-2026-XXXX`).
   - Clicking any attached document opens `DocumentOcrInspector` (side-by-side scan + Tesseract OCR fields/confidence on desktop; segmented tabs on mobile).
   - Staff mark documents `BRGY_VERIFIED`, `NEEDS_REPLACEMENT` (with remark), or `ESCALATED` (with remark), and message the resident (`Resident ↔ Barangay` channel) or LGU (`Barangay ↔ LGU` channel).
   - **Clear Gate:** `Clear Application (BRGY_CLEARED)` remains disabled until all documents are verified; once cleared, it unlocks LGU selection.
4. **Flow 4 — Barangay Walk-In Assisted Intake:**
   - `/brgy/assist` enables barangay personnel to search a resident in their `barangay_id`, stage supporting documents, and submit a walk-in application into `SUBMITTED` state.
5. **Flow 5 — LGU Program & Deterministic Rule Builder + RAG Knowledge Base:**
   - LGU officers manage programs on `/lgu/programs` and edit metadata, eligibility rules (`==`, `!=`, `<`, `<=`, `>`, `>=`, `IN`, `EXISTS`, `age`), and required document slots on `/lgu/programs/:id/edit`.
   - Includes an interactive **Rule Simulator** (testing rules live against sample resident profiles) and a **RAG Knowledge Base Panel** (`STALE → INDEXING → CURRENT` re-index trigger).
6. **Flow 6 — LGU Escalation Adjudication, Gated Selection & Distribution Recording:**
   - `/lgu/applicants` shows cross-barangay submissions with filterable eligibility match counts (`4/4 Rules Met`) and barangay review states (`PENDING`, `CLEARED`, `ESCALATED`).
   - Unresolved `PENDING` or `ESCALATED` rows display a locked selection state (`409` Selection Guard explanation).
   - On `/lgu/applicants/:id`, LGU staff adjudicate escalated documents (`ESCALATED → LGU_VERIFIED`), select eligible applicants (`LGU_SELECTED`), record aid payouts on `/lgu/distributions` (`DISTRIBUTED`), export CSV/JSON rosters, and audit every action on `/lgu/audit`.

---

## 2. Phased Implementation Roadmap

### Phase 1: Simple Local Backend (`server/`) & SQLite Seed Database
* **Goal:** Provide a lightweight, zero-hassle REST backend so switching between Barangay and LGU views persists real state transitions and enforces domain guards.
* **Deliverables:**
  * `server/requirements.txt`: `fastapi`, `uvicorn`, `pydantic`.
  * `server/database.py`: Creates `server/qualifil_web.db` with tables `lgus`, `barangays`, `staff_users`, `residents`, `duplicate_flags`, `programs`, `program_rules`, `applications`, `application_documents`, `case_threads`, `case_messages`, `distributions`, and `audit_logs` (with SQLite `BEFORE UPDATE` and `BEFORE DELETE` `ABORT` triggers on `audit_logs`).
  * `server/seed.py`: Idempotently populates:
    * 1 LGU (`lgu-cswdo-silay` — *City Social Welfare and Development Office – Silay City*) and 1 Barangay (`brgy-hawaiian` — *Brgy. Hawaiian, Silay City*).
    * 3 demo staff accounts (`admin@qualifil.gov.ph`, `brgy.hawaiian@qualifil.gov.ph`, `lgu.cswdo@qualifil.gov.ph`) plus 2 pending sign-up requests for the Admin approval queue.
    * 12 residents, all living in Brgy. Hawaiian (address recorded as `Brgy. Hawaiian, Silay City`, never a house or street number), covering `VERIFIED`, `PENDING_REVIEW`, `NEEDS_CORRECTION`, and 1 active `DuplicateFlag` pair.
    * 6 real CSWDO/DSWD programs (*AICS*, *Social Pension for Indigent Senior Citizens*, *Educational Financial Assistance*, *PWD Assistive Device & Medical Assistance*, *Solo Parent Welfare Assistance*, *Sustainable Livelihood Program*) with deterministic rule JSON and `CURRENT` / `STALE` / `INDEXING` RAG index statuses.
    * 9 applications (`QF-2026-8841`, `QF-2026-7120`, `QF-2026-9012`, etc.) spanning `SUBMITTED` (with `FLAGGED_FOR_REVIEW` OCR docs), `BRGY_CLEARED`, `ESCALATED`, `LGU_SELECTED`, and `DISTRIBUTED`, plus seeded `RESIDENT_BRGY` and `BRGY_LGU` case messages.
  * `server/rules.py`: Pure Python deterministic rule evaluator (`MET` / `UNMET` / `UNKNOWN`) powering the LGU Rule Simulator.
  * `server/main.py`: FastAPI REST endpoints (`/api/v1/auth/login`, `/api/v1/auth/switch-role`, `/api/v1/dashboard/summary`, `/api/v1/residents/*`, `/api/v1/applications/*`, `/api/v1/documents/*`, `/api/v1/brgy/walk-in-assist`, `/api/v1/programs/*`, `/api/v1/distributions/*`, `/api/v1/threads/*`, `/api/v1/audit-logs`, `/api/v1/exports/applicants`, `/api/v1/dev/reset`) with CORS enabled for Expo Web.

### Phase 2: Expo Web Project Setup, Theme Tokens & Responsive Shell
* **Goal:** Configure Expo Web with the `70/15/15` design system and responsive desktop/mobile-browser navigation chrome.
* **Deliverables:**
  * `package.json`, `app.json`, `tsconfig.json`: Expo SDK 52+ web setup (`expo`, `react-native-web`, `react-native-safe-area-context`, `@expo/vector-icons`).
  * `src/theme/tokens.ts` & `src/theme/status.ts`: Exact `#2562dd` (70%), `#d81522` (15%), `#f8ba09` (15%), `#16a34a` semantic green, `#f6f8fc` canvas, 8pt spacing scale, typography, and shadows.
  * `src/hooks/useBreakpoint.ts`: Returns `{ tier: 'mobile' | 'tablet' | 'desktop', isMobile, isTablet, isDesktop, width }`.
  * `src/context/AuthContext.tsx`: Manages active staff session, token persistence (`sessionStorage` on web / in-memory fallback), `login()`, `switchRole(targetUserId)`, `logout()`, and role-guarded route checks (`/403` on unauthorized role access).
  * `src/components/shell/*`: `LogoCircle`, `ResponsiveShell`, `DesktopSidebar` (`260px`), `TopUtilityBar` (with `RoleSwitcherPill` + `"Reset Demo Data"` button), `MobileTopHeader`, and `MobileFloatingNav` (detached pill bar for `< 768px` mobile browsers).

### Phase 3: Shared Operational Components (Responsive Desktop ↔ Mobile)
* **Goal:** Build reusable data display, OCR inspection, and messaging components that automatically adapt to desktop and mobile browser viewports.
* **Deliverables:**
  * `src/components/shared/KpiCardGrid.tsx`: 4-column row on desktop, 2×2 grid on mobile browser.
  * `src/components/shared/ResponsiveDataView.tsx`: Renders sortable/filterable multi-column tables on `>= 768px` and single-column breathable cards (`20px` gutters, `16px` gap) on `< 768px`.
  * `src/components/shared/DocumentOcrInspector.tsx`: 50/50 split scan + OCR parser on `>= 768px`; segmented tab switcher (`[Document Scan]` | `[OCR Fields & Match]`) with sticky bottom decision bar on `< 768px`.
  * `src/components/shared/CaseMessagingDrawer.tsx`: `420px` right drawer on `>= 768px`; full-screen modal sheet on `< 768px`; enforces `Resident ↔ Barangay` and `Barangay ↔ LGU` channel tabs with EN / TL / HIL quick-reply chips.
  * `src/components/shared/ConfirmActionDialog.tsx`: In-app confirmation & remark modal for approvals, rejections, escalations, and payouts.

### Phase 4: Barangay Web Portal Screens (`BARANGAY` Role)
* **Goal:** Implement all 6 Barangay operational views scoped to `user.barangay_id`.
* **Deliverables:**
  * `BrgyDashboardScreen.tsx` (`/brgy/dashboard`): 4 actionable KPI cards, `"Closing Soon"` urgent submissions list, and unread resident/LGU message shortcuts.
  * `BrgyResidentsScreen.tsx` (`/brgy/residents`): Search + status tabs (`PENDING_REVIEW`, `NEEDS_CORRECTION`, `VERIFIED`, `REJECTED`, `DUPLICATE_FLAGGED`).
  * `BrgyResidentDetailScreen.tsx` (`/brgy/residents/:id`): Resident profile attributes, ID document viewer, side-by-side/tabbed `DuplicateFlag` comparison panel, and Residency Decision Bar (`Approve`, `Request Correction`, `Reject`).
  * `BrgyApplicationsScreen.tsx` (`/brgy/applications`): Live `QF-2026-XXXX` feed filterable by program, review state (`PENDING`, `CLEARED`, `ESCALATED`), and OCR flag count.
  * `BrgyApplicationReviewScreen.tsx` (`/brgy/applications/:id`): Frozen snapshot viewer, deterministic rule breakdown (`MET` / `UNMET` / `UNKNOWN`), per-document `BRGY_VERIFIED` / `NEEDS_REPLACEMENT` / `ESCALATED` controls, `Clear Application` gate (disabled while flagged docs remain), `Escalate to LGU` action, and `CaseMessagingDrawer` trigger.
  * `BrgyWalkInAssistScreen.tsx` (`/brgy/assist`): Resident lookup + assisted document staging & walk-in submission form.

### Phase 5: LGU Web Portal Screens (`LGU` Role)
* **Goal:** Implement all 7 LGU operational and governance views scoped to `user.lgu_id`.
* **Deliverables:**
  * `LguDashboardScreen.tsx` (`/lgu/dashboard`): Cross-barangay funnel metrics, unresolved `ESCALATED` alerts, and closing-soon program deadlines.
  * `LguProgramsScreen.tsx` (`/lgu/programs`): Program list with lifecycle badges (`DRAFT`, `PUBLISHED`, `ARCHIVED`), RAG index status pills, and `"New Program"` CTA.
  * `LguProgramEditorScreen.tsx` (`/lgu/programs/:id/edit`): Program metadata form, interactive Deterministic Rule Builder (`field`, `operator`, `value`), required document slot editor, live **Rule Simulator** drawer/section, and RAG **Re-Index Knowledge Base** control (`STALE → INDEXING → CURRENT`).
  * `LguApplicantsScreen.tsx` (`/lgu/applicants`): Cross-barangay applicant table/cards with Program, Barangay, Match Count, and Review State filters; displays locked `409` Selection Guard badges on un-cleared/escalated rows; includes CSV & JSON roster export buttons.
  * `LguApplicantEvalScreen.tsx` (`/lgu/applicants/:id`): Frozen snapshot audit, Escalated Document adjudication (`LGU_VERIFIED` / `REJECTED` with `DocumentOcrInspector`), `Barangay ↔ LGU` messaging trigger, and gated `Select Applicant (LGU_SELECTED)` / `Mark Not Selected` decision bar.
  * `LguDistributionsScreen.tsx` (`/lgu/distributions`): Roster of `LGU_SELECTED` beneficiaries grouped by program and barangay with individual and batch `Record Distribution (DISTRIBUTED)` actions.
  * `LguAuditLogScreen.tsx` (`/lgu/audit`): Read-only, filterable governance audit log viewer (`Actor`, `Role`, `Action`, `Entity`, `State Transition`, `Timestamp`).

### Phase 6: Cross-Role Integration, Responsive Verification & Polish
* **Goal:** Verify end-to-end Barangay → LGU handoffs and mobile browser responsiveness.
* **Deliverables:**
  * Run TypeScript (`npx tsc --noEmit`) and Expo Web static bundle (`npx expo export --platform web`) checks.
  * Execute full desktop (`1280 × 800`) and mobile browser (`390 × 844`) QA scripts.

---

## 3. Running the Stack Locally

```bash
# Terminal 1 — Start the Simple Local Backend (FastAPI + SQLite)
cd server
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Terminal 2 — Start Expo Web
cd ..
npm install
npx expo start --web
```

---

## 4. End-to-End QA & Responsive Verification Matrix

| Test Case | Viewport | Steps & Expected Result |
| :--- | :--- | :--- |
| **1. Role Switcher Continuity** | Desktop (`1280×800`) | Sign in as `Brgy. Hawaiian Treasurer` → approve a `PENDING_REVIEW` resident → click top-bar **Switch Role** → pick the CSWDO Silay account → open `/lgu/applicants` → confirm resident now shows `VERIFIED` and `AuditLog` recorded both the approval and role context. |
| **2. OCR Flag & Clearance Gate** | Desktop (`1280×800`) | In `BARANGAY` view, open an application with a `FLAGGED_FOR_REVIEW` document → confirm `Clear Application` button is disabled → open `DocumentOcrInspector` → verify or request replacement → once all docs are `BRGY_VERIFIED`, confirm `Clear Application` succeeds (`BRGY_CLEARED`). |
| **3. Escalation → LGU Selection Guard** | Desktop (`1280×800`) | Escalate a flagged document with a remark (`ESCALATED`) → switch to `LGU` view → confirm `/lgu/applicants` shows the selection button locked (`409` guard) → open `/lgu/applicants/:id` → adjudicate doc to `LGU_VERIFIED` → confirm `Select Applicant (LGU_SELECTED)` unlocks and succeeds. |
| **4. Distribution Payout Loop** | Desktop (`1280×800`) | In `LGU` view, open `/lgu/distributions` → record payout for an `LGU_SELECTED` beneficiary → verify state transitions to `DISTRIBUTED` and appears in `/lgu/audit`. |
| **5. Channel Isolation** | Desktop & Mobile | In `BARANGAY` view, open `CaseMessagingDrawer` → verify both `Resident ↔ Barangay` and `Barangay ↔ LGU` tabs work. Switch to `LGU` view → verify only `Barangay ↔ LGU` is available (no `Resident ↔ LGU` channel). |
| **6. Mobile Browser Responsiveness** | Mobile (`390×844`) | Resize browser or open on mobile viewport → confirm left sidebar collapses into `MobileTopHeader` + detached pill `MobileFloatingNav`, tables become single-column cards, `DocumentOcrInspector` uses segmented `[Document Scan]` / `[OCR Fields]` tabs, touch targets are `>= 44×44px`, and `scrollWidth === 390` (zero horizontal overflow). |
| **7. Program Rule Builder & Simulator** | Desktop & Mobile | In `LGU` view, open `/lgu/programs/:id/edit` → add a rule (`monthly_income <= 15000`) → run **Rule Simulator** against sample resident profiles → verify `MET` / `UNMET` / `UNKNOWN` output and trigger RAG re-index (`STALE → CURRENT`). |
