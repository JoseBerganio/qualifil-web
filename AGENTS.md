# Agent & Engineering Guidelines (`AGENTS.md`)

**Repository Target:** `qualifil-web` (Barangay & LGU Operational Web Portal + Simple Local Backend)  
**Frontend Stack:** React Native + Expo Web + TypeScript (`StyleSheet`, `@expo/vector-icons`, `react-native-safe-area-context`, `react-native-web`, `useWindowDimensions`)  
**Simple Backend Stack:** Python 3.11+ + FastAPI + Uvicorn + SQLite (`server/main.py`, `server/qualifil_web.db`)  
**Domain Hierarchy:** `LGU → Barangays → Residents` (*Simultaneous visibility never grants simultaneous authority*)

---

## 1. Prime Directives & Architectural Boundaries

1. **Operational Web Scope (`BARANGAY` & `LGU` Roles):**
   - `qualifil-web` is the government operations counterpart to `qualifil-mobile`.
   - Implement the complete **Barangay Staff Portal (`/brgy/*`)** and **LGU Officer Portal (`/lgu/*`)**, plus the shared authentication/role-switching shell (`/login`, `/signup`, `/403`).
   - **Lightweight Technical Provisioning Boundary:** Do **not** build an operational Superadmin override view that approves residents, verifies documents, or selects beneficiaries. If a lightweight staff account list/provision drawer is exposed for demo setup, it must remain strictly technical (account creation/deactivation only) per `SECURITY.md` Decision 001.
2. **Administrator Scope (`ADMIN` Role):**
   - The `ADMIN` console (`/admin/*`) is strictly technical: system overview metrics, staff account provisioning/deactivation, access-request approval/rejection, and portal settings.
   - Admins may **view** current LGU personnel and Barangay Hawaiian officials, but every operational action (residency decisions, document review, clearance, escalation, selection, payouts) stays with the `BARANGAY` and `LGU` portals. Admin calls to `/brgy/*` or `/lgu/*` data mutations return `403 Forbidden`.
3. **Simple Backend as Single Source of Truth:**
   - All state transitions (residency verification, OCR document verification/replacement/escalation, barangay clearance, LGU program publishing, LGU beneficiary selection, payout distribution, case messaging, and audit logging) **must** execute against the local FastAPI + SQLite backend (`http://localhost:8000/api/v1`).
   - Do **not** isolate Barangay state and LGU state in separate client-only React states. Switching from **BRGY View** to **LGU View** (via the top-bar Role Switcher, `/login` quick-switch, or a second browser tab) must read and mutate the same SQLite database so cross-role workflows work end-to-end.
4. **Expo Web + Responsive Mobile-Browser First:**
   - The web application runs on **Expo Web** (`npx expo start --web` and `npx expo export --platform web`).
   - Every screen and global drawer **must** adapt dynamically to viewport width via `useBreakpoint()`:
     - **Desktop (`>= 1024px`):** Fixed `260px` left sidebar, top utility header with BRGY/LGU role switcher, multi-column data tables, 50/50 split-screen OCR inspector, and `420px` right-docked messaging drawer.
     - **Tablet (`768px – 1023px`):** Collapsible navigation rail (`72px` / `240px`), 2-column KPI grids, compact tables/cards, and slide-over drawers.
     - **Mobile Browser (`< 768px`):** Desktop sidebar disappears; replaced by a compact top header + detached floating pill bottom bar (`FloatingNavBar` pattern from `qualifil-mobile`), single-column stacked cards (`20px` horizontal gutters, `24px` section gaps, `116px` bottom scroll padding), segmented tabbed OCR & duplicate views, and full-screen bottom-sheet modals.
5. **Strict Visual & Palette Continuity:**
   - Enforce the **70% `#2562dd` (Primary Blue) / 15% `#d81522` (Crimson Red) / 15% `#f8ba09` (Warm Gold)** ratio on `#f6f8fc` canvas surfaces as specified in `DESIGN_SYSTEMS.md`.
   - Render the brand emblem strictly as the official logo image (`assets/logo.png`) clipped into a circle via `LogoCircle`; never use a text `"logo"` placeholder.

---

## 2. Canonical Directory Structure

Agents implementing or extending `qualifil-web` must adhere to the following modular layout:

```text
qualifil-web/
├── App.tsx                                      # Root SafeAreaProvider + AuthProvider + ResponsiveShell + Router
├── app.json                                     # Expo Web configuration (metro bundler, web output, favicon)
├── package.json                                 # Expo, React Native Web, TypeScript, and helper scripts
├── tsconfig.json                                # Strict TypeScript configuration
├── AGENTS.md                                    # Engineering rules, state contracts, role guards, QA checklist
├── DESIGN_SYSTEMS.md                            # 70/15/15 color tokens, responsive breakpoints, component specs
├── IMPLEMENTATION_PLANS.md                      # Phased build roadmap (Backend + Web + Mobile Browser UI)
├── server/                                      # Simple Local Backend (FastAPI + SQLite)
│   ├── main.py                                  # FastAPI app, CORS, auth/role-switch, all /api/v1 endpoints
│   ├── database.py                              # SQLite connection, schema DDL, append-only audit triggers
│   ├── seed.py                                  # Idempotent realistic seed data (Brgy. Hawaiian, CSWDO Silay)
│   ├── rules.py                                 # Deterministic rule evaluator & simulator (==, !=, <, <=, >, >=, IN, EXISTS)
│   └── requirements.txt                         # fastapi, uvicorn, pydantic
└── src/
    ├── types/
    │   ├── auth.ts                              # StaffRole ('ADMIN' | 'BARANGAY' | 'LGU'), StaffUser, SessionState
    │   ├── domain.ts                            # Resident, DuplicateFlag, DocumentOcr, Application, Program, Rule, AuditLog
    │   └── messaging.ts                         # CaseThread, CaseMessage, MessageChannel ('RESIDENT_BRGY' | 'BRGY_LGU')
    ├── theme/
    │   ├── tokens.ts                            # Exact 70/15/15 palette, spacing scale, typography, elevation shadows
    │   └── status.ts                            # Badge styles for Residency, Application, OCR, Eligibility & Index states
    ├── hooks/
    │   ├── useBreakpoint.ts                     # Viewport classifier ('mobile' | 'tablet' | 'desktop') + layout helpers
    │   └── useScopedApi.ts                      # Typed fetch wrapper attaching active Bearer session token
    ├── context/
    │   └── AuthContext.tsx                      # Login, Logout, BRGY <-> LGU instant role switcher, active org scope
    ├── components/
    │   ├── shell/
    │   │   ├── LogoCircle.tsx                   # Circular emblem rendering the official assets/logo.png mark
    │   │   ├── ResponsiveShell.tsx              # Switches between Desktop Sidebar Layout & Mobile Bottom-Nav Layout
    │   │   ├── DesktopSidebar.tsx               # Fixed 260px role-aware left navigation with live queue badges
    │   │   ├── TopUtilityBar.tsx                # Breadcrumbs, org scope indicator, BRGY <-> LGU Role Switcher pill
    │   │   ├── MobileTopHeader.tsx              # Compact <768px header with LogoCircle, scope badge & role switch
    │   │   └── MobileFloatingNav.tsx            # Detached pill bottom bar (4 primary role tabs + "More" sheet)
    │   ├── shared/
    │   │   ├── KpiCardGrid.tsx                  # 4-col desktop / 2x2 mobile actionable metric cards
    │   │   ├── ResponsiveDataView.tsx           # Renders DataTable on >=768px and stacked ActionCards on <768px
    │   │   ├── StatusBadge.tsx                  # Deterministic color-coded pills with indicator dot
    │   │   ├── DocumentOcrInspector.tsx         # Split-pane (>=768px) / Segmented-tab (<768px) OCR & scan reviewer
    │   │   ├── CaseMessagingDrawer.tsx          # Side drawer (>=768px) / Bottom sheet (<768px) with strict channel tabs
    │   │   └── ConfirmActionDialog.tsx          # Cross-platform modal dialog (never use window.confirm or Alert.alert)
    └── screens/
        ├── shared/
        │   ├── StaffLoginScreen.tsx             # /login — Provisioned staff login + 1-click BRGY / LGU demo cards
        │   └── UnauthorizedScreen.tsx           # /403 — Role boundary violation screen with safe return CTA
        ├── barangay/
        │   ├── BrgyDashboardScreen.tsx          # /brgy/dashboard — KPIs, Closing Soon alerts, unread threads
        │   ├── BrgyResidentsScreen.tsx          # /brgy/residents — Filterable queue (PENDING_REVIEW, DUPLICATE_FLAGGED, etc.)
        │   ├── BrgyResidentDetailScreen.tsx     # /brgy/residents/:id — Profile, ID proof, side-by-side Duplicate check
        │   ├── BrgyApplicationsScreen.tsx       # /brgy/applications — Live QF-2026-XXXX feed + OCR flag filters
        │   ├── BrgyApplicationReviewScreen.tsx  # /brgy/applications/:id — Snapshot, per-doc review, Clear / Escalate gate
        │   └── BrgyWalkInAssistScreen.tsx       # /brgy/assist — Assisted intake & document upload for walk-in residents
        └── lgu/
            ├── LguDashboardScreen.tsx           # /lgu/dashboard — Cross-barangay funnel, escalations, deadlines
            ├── LguProgramsScreen.tsx            # /lgu/programs — Program catalog (DRAFT / PUBLISHED / ARCHIVED) + KB status
            ├── LguProgramEditorScreen.tsx       # /lgu/programs/:id/edit — Metadata, Rule Builder, Simulator, RAG Re-index
            ├── LguApplicantsScreen.tsx          # /lgu/applicants — Master table, 409 Selection Guard, CSV/JSON export
            ├── LguApplicantEvalScreen.tsx       # /lgu/applicants/:id — Snapshot audit, Escalated doc adjudication, Select
            ├── LguDistributionsScreen.tsx       # /lgu/distributions — LGU_SELECTED roster & single/batch payout recording
            └── LguAuditLogScreen.tsx            # /lgu/audit — Immutable filterable governance log viewer
```

---

## 3. Cross-Platform Lifecycle & Role Authority Matrix

Every web action corresponds to a deterministic state machine transition shared with `qualifil-mobile` (`[source: 1]`):

| Lifecycle Phase | `qualifil-mobile` (Resident) | `BARANGAY` Web Portal (`barangay_id` scope) | `LGU` Web Portal (`lgu_id` scope) |
| :--- | :--- | :--- | :--- |
| **1. Program Setup** | `ProgramHeroContainer`, `ProgramsCatalogScreen`, `ChatDiscoveryModal` | Read-only catalog of published LGU programs | **Programs & Rule Builder + RAG KB** (`DRAFT → PUBLISHED → ARCHIVED`, `STALE → INDEXING → CURRENT`) |
| **2. Onboarding & Residency** | `SignUpScreen → ProfileScreen` (`PENDING_REVIEW → VERIFIED / NEEDS_CORRECTION / REJECTED`) | **Residency Queue, Resident Detail & Duplicate Review** (Approve, Request Correction, Reject, Resolve DuplicateFlag) | Read-only residency badge on submitted applicants |
| **3. Application & OCR** | `ActionPlanScreen → SubmissionScreen` (`QF-2026-XXXX`, stage: `SUBMITTED`) | **Applications Queue & Document/OCR Inspector** (`AUTO_CONSISTENT` vs `FLAGGED_FOR_REVIEW`) | Simultaneous read-only visibility into incoming `SUBMITTED` queue |
| **4. Triage & Escalation** | `HistoryScreen` (`SUBMITTED → BRGY_CLEARED` / `ESCALATED`) | **Application Review Workspace** (`BRGY_VERIFIED`, `NEEDS_REPLACEMENT`, `Clear`, or `Escalate` with remark) | **Escalated Documents Adjudication** (`ESCALATED → LGU_VERIFIED` or `REJECTED`) |
| **5. Selection & Payout** | `HistoryScreen` (`LGU_SELECTED → DISTRIBUTED`) | Read-only status tracking & `Barangay ↔ LGU` case thread | **Gated Applicant Selection** (`LGU_SELECTED`) & **Distribution Recording** (`DISTRIBUTED`) |

---

## 4. Simple Backend & State Guard Contracts (`server/`)

The simple local backend enforces the exact domain invariants from `qualifil-backend/docs/architecture/ARCHITECTURE.md` and `SECURITY.md`:

### 4.1 Role-Based Tenancy & Route Guards
- **Identity Resolution:** Every API request carries `Authorization: Bearer <token>`. The backend resolves `role` (`BARANGAY` or `LGU`), `barangay_id`, and `lgu_id` strictly from the session record—never from query parameters.
- **Barangay Scope (`BARANGAY`):** Can only read/mutate residents, documents, and applications matching their `barangay_id`. Attempting to access another barangay's record returns `403 Forbidden`. Cannot publish programs, select beneficiaries (`LGU_SELECTED`), or record payouts (`DISTRIBUTED`).
- **LGU Scope (`LGU`):** Can read all residents/applications within their `lgu_id`, manage programs/rules/KB, adjudicate `ESCALATED` documents, select beneficiaries, record distributions, and inspect the `AuditLog`. Cannot approve/reject resident residency (`403 Forbidden`).

### 4.2 Mandatory Business Invariants (Enforced Server-Side)
1. **Barangay Clearance Gate (`POST /api/v1/applications/:id/clear`):**
   - Blocked (`409 Conflict`, code `UNRESOLVED_DOCUMENTS`) while **any** attached document on the application has status `FLAGGED_FOR_REVIEW`, `OCR_PROCESSING`, or `NEEDS_REPLACEMENT`.
   - All attached documents must be `BRGY_VERIFIED` (or `AUTO_CONSISTENT` confirmed by staff) before transitioning `barangay_review` from `PENDING` to `CLEARED`.
2. **Barangay Escalation Rule (`POST /api/v1/applications/:id/escalate` & `POST /api/v1/documents/:id/review`):**
   - Transitioning an application or document to `ESCALATED` **requires** a non-empty `remark` explaining the discrepancy or suspected forgery (`400 Bad Request` if blank).
3. **LGU Selection Guard (`POST /api/v1/applications/:id/select`):**
   - Blocked (`409 Conflict`, code `SELECTION_GUARD_FAILED`) unless:
     - `resident.residency_status === 'VERIFIED'`
     - `application.barangay_review === 'CLEARED'` (or all escalated documents have been adjudicated to `LGU_VERIFIED`)
     - `application.version` matches the client's expected version (optimistic concurrency protection).
   - The UI must surface this guard clearly (showing a lock icon and plain-language reason on unready rows, and handling `409` responses cleanly).
4. **Case-Scoped Messaging Channel Isolation (`POST /api/v1/threads/:applicationId/messages`):**
   - Supports exactly two channels per application case:
     - `RESIDENT_BRGY` (accessible by `BARANGAY` staff for that `barangay_id` and the applicant resident)
     - `BRGY_LGU` (accessible by `BARANGAY` staff for that `barangay_id` and `LGU` officers for that `lgu_id`)
   - **Never** allow `RESIDENT_LGU` direct messaging (`403 Forbidden`).
   - Supports English (`en`), Tagalog (`tl`), and Hiligaynon (`hil`) messages and quick-reply templates.
5. **Immutable Submission Snapshot & Append-Only Audit Log:**
   - Once submitted, `application.snapshot` (profile attributes, evaluated rules, document metadata) is frozen; editing a program's rules later never alters historical snapshots.
   - Every state transition writes an entry to `audit_logs` (`actor_name`, `role`, `action`, `entity_type`, `entity_id`, `previous_state`, `new_state`, `remark`, `created_at`). `UPDATE` and `DELETE` on `audit_logs` are blocked at the SQLite trigger level.

---

## 5. Responsive Engineering Rules (Expo Web Desktop ↔ Mobile Browser)

Agents must test and verify every screen at both **Desktop (`1280 × 800`)** and **Mobile Browser (`390 × 844`)** viewports:

1. **Zero Horizontal Overflow (`scrollWidth <= viewportWidth`):**
   - Never render wide un-wrapped tables or fixed `> 350px` horizontal cards on viewports `< 768px`.
   - Use `ResponsiveDataView` so desktop renders structured, sortable tables and mobile renders vertical action cards.
2. **Navigation Adaptation:**
   - On `desktop` (`>= 1024px`), render `DesktopSidebar` + `TopUtilityBar`.
   - On `mobile` (`< 768px`), hide `DesktopSidebar` and render `MobileTopHeader` + `MobileFloatingNav` (`bottom: 20`, `left: 24`, `right: 24`, `height: 66`, `borderRadius: 33`) matching `qualifil-mobile`'s detached pill bar.
3. **Touch Targets & Safe Scroll Clearance:**
   - Every interactive control (filter chips, icon buttons, table/card action buttons, role switcher pills) must be at least **`44px × 44px`**.
   - Every mobile `ScrollView` must include `paddingBottom: 116` (`SPACING.bottomSafe`) so bottom cards scroll cleanly above `MobileFloatingNav` or sticky mobile decision bars.
4. **Cross-Platform Dialogs:**
   - Never call `window.alert()`, `window.confirm()`, or React Native's `Alert.alert()` (which is a no-op on `react-native-web`). Always use `ConfirmActionDialog`.

---

## 6. Pre-Delivery Verification Checklist

Before concluding any implementation task on `qualifil-web`:
- [ ] Simple backend (`server/main.py`) starts cleanly, seeds SQLite data idempotently, and passes role-guard & 409 selection-guard checks.
- [ ] Staff Login (`/login`) and top-bar **BRGY ↔ LGU Role Switcher** switch roles seamlessly while preserving live database state.
- [ ] Palette follows **70% `#2562dd`**, **15% `#d81522`**, **15% `#f8ba09`** on `#f6f8fc` / `#ffffff` surfaces, with the official circular `assets/logo.png` mark.
- [ ] All 6 Barangay screens and all 7 LGU screens are implemented and reachable with zero dead ends.
- [ ] Global Document & OCR Inspector displays side-by-side on desktop (`>= 768px`) and segmented tabs (`Document Scan` | `OCR Fields & Match`) on mobile (`< 768px`).
- [ ] Case-Scoped Messaging Drawer enforces `Resident ↔ Barangay` and `Barangay ↔ LGU` channel separation.
- [ ] Opening the Expo Web build in a `390 × 844` mobile browser viewport transitions cleanly to the mobile header + floating bottom nav + stacked card layout with zero horizontal scrolling.
- [ ] `npx tsc --noEmit` and `npx expo export --platform web` pass with zero errors.
