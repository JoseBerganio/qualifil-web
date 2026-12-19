# Qualifil Web Portal — Design System (`DESIGN_SYSTEMS.md`)

**Version:** 1.0 (`qualifil-web` — Barangay & LGU Operational Web Portal)  
**Target Platform:** Expo Web (`react-native-web` + TypeScript) with Responsive Desktop, Tablet & Mobile Browser Adaptation  
**Visual Continuity:** Extends `qualifil-mobile`'s **Calm Civic Minimalism** and strict **70 / 15 / 15** brand color system to multi-role government operations.

---

## 1. Design Philosophy & Cross-Platform Continuity

Barangay staff and LGU officers review dozens of applications, OCR scans, and duplicate residency checks daily—often switching between desktop office monitors and personal smartphones during field payouts or barangay duty. `qualifil-web` preserves the exact visual language of `qualifil-mobile` so residents, barangay workers, and LGU officers experience one unified civic system:

1. **Same Palette, Operational Hierarchy:** Uses the exact `#2562dd` / `#d81522` / `#f8ba09` color system established in `qualifil-mobile` (`tokens.ts`), calibrated so high-density operational queues remain calm, scannable, and high-contrast.
2. **Deterministic Visual Signifiers:** Statuses (`VERIFIED`, `PENDING_REVIEW`, `NEEDS_CORRECTION`, `FLAGGED_FOR_REVIEW`, `AUTO_CONSISTENT`, `BRGY_CLEARED`, `ESCALATED`, `LGU_SELECTED`, `DISTRIBUTED`) use consistent semantic fills, borders, and indicator dots across desktop tables and mobile cards.
3. **True Structural Responsiveness (Not Shrunken Desktop):** When opened on a mobile browser (`< 768px`), `qualifil-web` does not squeeze a desktop sidebar or 8-column table onto a phone screen. Instead, it transforms into a native-feeling mobile web shell featuring the detached floating pill navigation bar, stacked action cards, segmented OCR/duplicate inspectors, and full-height bottom sheets.
4. **Visibility vs. Authority Clarity:** Read-only cross-role views (e.g., LGU viewing a `PENDING` barangay application, or Barangay viewing a published LGU program) display clear lock/scope indicators explaining why an action is gated.

---

## 2. Color System & Strict 70 / 15 / 15 Distribution

All color tokens are shared verbatim with `qualifil-mobile/src/theme/tokens.ts` so components and status badges maintain 100% visual fidelity across mobile and web.

### 2.1 Brand Palette Tokens

| Token Name | Hex Value | Target Ratio | Semantic Role & Allowed Operational Surfaces |
| :--- | :--- | :--- | :--- |
| `colors.primary` | **`#2562dd`** | **70%** | **Primary Civic Blue.** Anchors active sidebar/bottom-nav items, the official circular logo mark (`assets/logo.png`), primary operational CTAs (`Approve Residency`, `Clear Application`, `Publish Program`, `Select Beneficiary`, `Record Payout`), `MET` eligibility rules, `SUBMITTED` stage pills, `AUTO_CONSISTENT` OCR badges, and active Barangay role indicators. |
| `colors.primaryDark` | **`#1b49a8`** | *(Part of 70%)* | Hover/pressed state for `#2562dd` buttons and high-contrast focus rings. |
| `colors.primaryLight` | **`#eef3fd`** | *(Part of 70%)* | Active navigation pill background, selected table row highlight, KPI icon containers, and `SUBMITTED` / `MET` badge fills. |
| `colors.primarySoft` | **`#dbe6fc`** | *(Part of 70%)* | Subtle `1px` borders on active cards, role switcher pills, and callout banners. |
| `colors.crimson` | **`#d81522`** | **15%** | **Alert, Escalation Risk & Rejection Accent.** Reserved strictly for `FLAGGED_FOR_REVIEW` OCR discrepancies, `UNMET` eligibility rules, `REJECTED` residency/documents, `NEEDS_CORRECTION` / `NEEDS_REPLACEMENT` actions, `DuplicateFlag` risk badges, `"Closing Soon"` program alerts, locked `409` selection guard warnings, and destructive/logout actions. |
| `colors.crimsonLight` | **`#fdecee`** | *(Part of 15%)* | Tinted background for flagged OCR rows, rejection buttons, duplicate warning banners, and `UNMET` status pills. |
| `colors.gold` | **`#f8ba09`** | **15%** | **Pending Triage, Escalation & LGU Governance Accent.** Highlights `ESCALATED` cases/documents, `PENDING_REVIEW` residency queues, `BRGY_CLEARED` pipeline badges, `UNKNOWN` eligibility criteria, RAG knowledge base `STALE` / `INDEXING` states, and the **LGU View** role switcher badge. |
| `colors.goldDark` | **`#9a7000`** | *(Part of 15%)* | High-contrast dark amber text paired with `colors.goldLight` for WCAG AA compliance. |
| `colors.goldLight` | **`#fef8e6`** | *(Part of 15%)* | Soft warm background for `PENDING_REVIEW`, `ESCALATED`, `BRGY_CLEARED`, and `UNKNOWN` pills. |

### 2.2 Neutral Surface & Controlled Functional Accent Tokens

| Token Name | Hex Value | Usage |
| :--- | :--- | :--- |
| `colors.background` | **`#f6f8fc`** | Primary application canvas behind cards, tables, and workspaces. |
| `colors.surface` | **`#ffffff`** | Sidebar, top header, KPI cards, data tables, mobile action cards, OCR inspector panes, and drawers. |
| `colors.border` | **`#e4e9f2`** | `1px` structural borders for cards, table dividers, inputs, and split panes. |
| `colors.textPrimary` | **`#0f172a`** | Primary headings, applicant names, reference numbers (`QF-2026-XXXX`), and table cell primary values. |
| `colors.textSecondary` | **`#475569`** | Subtitles, agency/barangay metadata, OCR extracted text, and secondary table columns. |
| `colors.textMuted` | **`#94a3b8`** | Placeholders, timestamps, inactive nav labels, and disabled helper hints. |
| `colors.success` | **`#16a34a`** | Controlled functional accent (<3% surface area) for `VERIFIED` residency, `BRGY_VERIFIED` / `LGU_VERIFIED` documents, `LGU_SELECTED`, `DISTRIBUTED` payouts, and `CURRENT` KB index status. |
| `colors.successLight` | **`#dcfce7`** | Soft background tint for verified and distributed status badges. |
| `colors.backdrop` | **`rgba(15, 23, 42, 0.45)`** | Modal and mobile drawer backdrop overlay. |

### 2.3 Color Guardrails
* **DO NOT** place white text on `#f8ba09` (fails contrast); pair `#f8ba09` fills with `#0f172a` text, or pair `colors.goldLight` (`#fef8e6`) fills with `colors.goldDark` (`#9a7000`) text.
* **DO NOT** use `#d81522` for decorative charts or neutral badges; red always signals an action required, an unmet criterion, a duplicate/OCR discrepancy, or a blocked/rejected state.

---

## 3. Responsive Breakpoints & Viewport Adaptation Rules

`qualifil-web` defines three deterministic viewport tiers via `useBreakpoint()` (`useWindowDimensions()`):

| Tier | Width Range | Primary Devices | Navigation Chrome | Data Presentation | Inspector & Drawers |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`mobile`** | `< 768px` | Mobile browsers (360px–430px phones, narrow split-screen windows) | `MobileTopHeader` (`56px`) + `MobileFloatingNav` detached pill bar (`66px` height, `bottom: 20`) | Single-column stacked cards (`20px` screen gutters, `16px` card gap, max 3 primary fields + status pill + full-width action buttons) | Full-screen modal sheets; segmented tab toggles (`[Scan]` / `[OCR Fields]`) |
| **`tablet`** | `768px – 1023px` | iPad / Android tablets, half-screen laptops | Collapsible `72px` icon rail (expands to `240px`) + `TopUtilityBar` | 2-column KPI grid + compact horizontal-safe table or 2-column card grid | `420px` right slide-over drawer |
| **`desktop`** | `>= 1024px` | Standard office desktops & laptops (1280px–1920px) | Fixed `260px` `DesktopSidebar` + `64px` `TopUtilityBar` (max content width `1360px`) | 4-column KPI row + full multi-column sortable/filterable DataTable with inline row actions | 50/50 side-by-side split pane + `420px` right-docked `CaseMessagingDrawer` |

### 3.1 Mobile Browser UI Transformation Checklist (`< 768px`)
When a Barangay worker or LGU officer opens `qualifil-web` in a mobile browser:
1. **Navigation Shell:**
   - The `260px` left sidebar unmounts completely.
   - `MobileTopHeader` renders at the top with the `37px` circular logo mark (`assets/logo.png`), current scope label (e.g., `Brgy. Hawaiian` or `CSWDO Silay`), and a compact **Role Switcher Pill** (`ADMIN` / `BARANGAY` / `LGU`) so switching views works on mobile browsers too.
   - `MobileFloatingNav` floats at `bottom: 20` (`left: 24`, `right: 24`, `borderRadius: 33`) with 4 primary destinations per role:
     - **Barangay Tabs:** `Overview` (`/brgy/dashboard`), `Residency` (`/brgy/residents`), `Applications` (`/brgy/applications`), `Walk-In` (`/brgy/assist`).
     - **LGU Tabs:** `Overview` (`/lgu/dashboard`), `Programs` (`/lgu/programs`), `Applicants` (`/lgu/applicants`), `More` (opens sheet for `Distributions` `/lgu/distributions` & `Audit Log` `/lgu/audit`).
2. **Tables → Stacked Mobile Cards:**
   - Every table row transforms into a `18px`-padded `#ffffff` card (`borderRadius: 18`, `1px` `#e4e9f2` border) displaying:
     - **Row 1:** Reference ID / Resident ID pill on left + deterministic `StatusBadge` on right.
     - **Row 2:** Primary Title (Resident Name or Program Title) + 1-line metadata subtitle (Barangay, Date, Rules Met).
     - **Row 3:** Full-width `44px` primary CTA (`Review Application`, `Inspect Residency`, `Evaluate & Select`, or `Record Payout`).
3. **Split Views → Segmented Mobile Tabs:**
   - `DocumentOcrInspector` switches from side-by-side panes to a top segmented control (`[Document Scan]` | `[OCR Fields & Match]`) with a sticky bottom bar (`Verify`, `Needs Replacement`, `Escalate`).
   - `DuplicateComparisonView` switches from 2-column side-by-side diff to `[Incoming Record]` | `[Existing Record]` tabs with red/gold discrepancy highlights.
4. **Bottom Clearance:**
   - All mobile `ScrollView` containers enforce `paddingBottom: 116` (`SPACING.bottomSafe`) so bottom cards and sticky action bars never collide with `MobileFloatingNav`.

---

## 4. Spacing Scale & Typography Tokens

### 4.1 8pt Spatial Grid (`src/theme/tokens.ts`)

| Token | Value | Desktop Application | Mobile Browser Application |
| :--- | :--- | :--- | :--- |
| `spacing.xs` | `4px` | Icon-to-label micro gaps, status dot margins | Same |
| `spacing.sm` | `8px` | Inline filter chip gaps, stacked metadata lines | Same |
| `spacing.md` | `12px` | Internal card element spacing, table cell vertical padding | Internal card spacing, 2×2 KPI grid gap |
| `spacing.base` | `16px` | Form field spacing, drawer section spacing | Vertical gap between list cards |
| `spacing.screenX` | **`20px`** | Drawer horizontal padding | **Mandatory left/right viewport gutter** |
| `spacing.cardPad` | **`20px`** | Standard card & KPI card internal padding | **Mandatory internal card padding** |
| `spacing.sectionGap` | **`24px`** | Desktop viewport gutter & vertical section spacing | **Mandatory vertical section spacing** |
| `spacing.xl` | `32px` | Desktop main workspace outer padding & modal breathing room | Auth screen vertical logo spacing |
| `spacing.bottomSafe` | **`116px`** | Standard footer clearance | **Mandatory `ScrollView` bottom clearance** |

### 4.2 Typography Scale

| Style Token | Size | Weight | Line Height | Letter Spacing | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `type.pageTitle` | `24px` | `800` | `30px` | `-0.4px` | Workspace screen titles (`Barangay Overview`, `Master Applicant Table`) |
| `type.screenTitle` | `22px` | `800` | `28px` | `-0.3px` | Mobile screen titles & Detail view headers |
| `type.kpiValue` | `26px` | `800` | `32px` | `-0.5px` | KPI metric numbers (`14`, `92%`, `3`) |
| `type.sectionTitle` | `17px` | `700` | `22px` | `-0.2px` | Card headers, queue section headers, drawer titles |
| `type.cardTitle` | `15.5px` | `700` | `21px` | `-0.1px` | Mobile card titles, program names, applicant names |
| `type.body` | `14px` | `400` | `21px` | `0px` | Table cells, remarks, descriptions, chat messages |
| `type.caption` | `12.5px` | `500` | `18px` | `0px` | Secondary metadata, timestamps, OCR confidence labels |
| `type.eyebrow` | `11px` | `700` | `14px` | `+0.8px` | Uppercase table column headers, section eyebrows, status badges |

---

## 5. Core Component Specifications

### 5.1 Circular Brand Emblem (`LogoCircle`)
* Renders the official logo image `assets/logo.png` (600 × 600 RGBA) clipped into a perfect circle (`borderRadius: size / 2`, `overflow: hidden`) with a thin white ring (`max(1, size * 0.04)`), used at `61px` / `71px` on `/login`, `38px` in `DesktopSidebar`, and `37px` in `MobileTopHeader`.
* Never substitute a text `"logo"` placeholder — the bitmap mark is the only sanctioned brand emblem.

### 5.2 Persistent Role Switcher (`RoleSwitcherPill`)
* Rendered in `TopUtilityBar` (desktop/tablet) and `MobileTopHeader` (mobile).
* Displays current active role and scope:
  * **Barangay Mode:** `#2562dd` badge (`BARANGAY • Brgy. Hawaiian`)
  * **LGU Mode:** `#f8ba09` fill with `#0f172a` bold text (`LGU • CSWDO Silay`)
  * **Admin Mode:** `#475569` fill with white text (`ADMIN • System Administration`)
* Tapping opens a compact popover/modal allowing instant one-click switching between provisioned demo accounts (`System Administrator`, `Brgy. Hawaiian Treasurer`, `CSWDO Silay Personnel`) via `POST /api/v1/auth/switch-role`, immediately re-routing to the corresponding dashboard while keeping all SQLite changes intact.

### 5.3 Global Document & OCR Inspector (`DocumentOcrInspector`)
* **Desktop (`>= 768px`):** Centered modal or wide split-drawer (`maxWidth: 1040px`) divided 50/50:
  * **Left Pane:** High-contrast document scan viewer with zoom controls (`100%` / `150%`), document type header, upload timestamp, and file size.
  * **Right Pane:** Tesseract OCR extraction panel displaying confidence percentage (`94%` in `#2562dd` vs `61%` in `#d81522`), extracted key-value fields (`Full Name`, `Birthdate`, `Address`, `ID Number`), and side-by-side comparison against the resident's profile (`Match` vs `Discrepancy` highlighted in `#fdecee` / `#d81522`).
* **Mobile (`< 768px`):** Full-screen modal with a 2-tab segmented switcher (`[Document Scan]` | `[OCR Fields & Match]`) and a sticky bottom action footer (`Mark Verified`, `Request Replacement`, `Escalate to LGU`).

### 5.4 Case-Scoped Messaging Drawer (`CaseMessagingDrawer`)
* **Desktop (`>= 768px`):** `420px` right-docked slide-over panel with `#ffffff` surface and `1px` `#e4e9f2` left border.
* **Mobile (`< 768px`):** Full-height bottom sheet modal.
* **Channel Boundary Tabs:**
  * When logged in as `BARANGAY`: Two tabs — **`Resident ↔ Barangay`** (message applicant about missing/blurry documents) and **`Barangay ↔ LGU`** (coordinate escalation context with LGU officers).
  * When logged in as `LGU`: Single active channel — **`Barangay ↔ LGU`** (with an explicit info banner: *"Direct resident messaging is restricted to Barangay personnel"*).
* Includes quick-insert trilingual templates (**English**, **Tagalog**, **Hiligaynon**) for common document replacement or clarification requests.

### 5.5 Deterministic Status Badges (`StatusBadge`)

| Domain | State | Background | Text Color | Dot Color |
| :--- | :--- | :--- | :--- | :--- |
| **Residency** | `VERIFIED` | `#dcfce7` | `#16a34a` | `#16a34a` |
| **Residency** | `PENDING_REVIEW` | `#fef8e6` | `#9a7000` | `#f8ba09` |
| **Residency** | `NEEDS_CORRECTION` / `REJECTED` | `#fdecee` | `#d81522` | `#d81522` |
| **OCR / Doc** | `AUTO_CONSISTENT` | `#eef3fd` | `#2562dd` | `#2562dd` |
| **OCR / Doc** | `FLAGGED_FOR_REVIEW` / `NEEDS_REPLACEMENT` | `#fdecee` | `#d81522` | `#d81522` |
| **OCR / Doc** | `BRGY_VERIFIED` / `LGU_VERIFIED` | `#dcfce7` | `#16a34a` | `#16a34a` |
| **OCR / Doc** | `ESCALATED` | `#fef8e6` | `#9a7000` | `#f8ba09` |
| **Application** | `SUBMITTED` | `#eef3fd` | `#2562dd` | `#2562dd` |
| **Application** | `BRGY_CLEARED` | `#fef8e6` | `#9a7000` | `#f8ba09` |
| **Application** | `LGU_SELECTED` / `DISTRIBUTED` | `#dcfce7` | `#16a34a` | `#16a34a` |
| **Rule Engine** | `MET` / `UNMET` / `UNKNOWN` | `#eef3fd` / `#fdecee` / `#fef8e6` | `#2562dd` / `#d81522` / `#9a7000` | `#2562dd` / `#d81522` / `#f8ba09` |
| **RAG Index** | `CURRENT` / `INDEXING` / `STALE` | `#dcfce7` / `#eef3fd` / `#fef8e6` | `#16a34a` / `#2562dd` / `#9a7000` | `#16a34a` / `#2562dd` / `#f8ba09` |

---

## 6. Elevation & Z-Index Layering

| Layer | Z-Index | Surface Style | Shadow Specification |
| :--- | :--- | :--- | :--- |
| **0 — Canvas** | `0` | `#f6f8fc` flat background | None |
| **1 — Cards & Tables** | `1` | `#ffffff`, `borderRadius: 18`, `1px` `#e4e9f2` border | `shadowColor: '#0f172a'`, `shadowOpacity: 0.04`, `shadowRadius: 8`, `elevation: 2` |
| **2 — Desktop Sidebar / Top Bar** | `10` | `#ffffff`, `1px` `#e4e9f2` border | `shadowColor: '#0f172a'`, `shadowOpacity: 0.03`, `shadowRadius: 6`, `elevation: 1` |
| **3 — Mobile Floating Pill Nav** | `20` | `#ffffff`, `borderRadius: 33`, `1px` `#e4e9f2` border | `shadowColor: '#0f172a'`, `shadowOpacity: 0.10`, `shadowRadius: 18`, `elevation: 8` |
| **4 — Slide-Over Drawers** | `30` | `#ffffff` over `rgba(15, 23, 42, 0.45)` backdrop | `shadowColor: '#0f172a'`, `shadowOpacity: 0.16`, `shadowRadius: 24`, `elevation: 14` |
| **5 — OCR Inspector & Modals** | `40` | `#ffffff`, `borderRadius: 24` | `shadowColor: '#0f172a'`, `shadowOpacity: 0.20`, `shadowRadius: 28`, `elevation: 18` |
