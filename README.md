# qualifil-web

Government-facing web portal for Qualifil: **one modular React application** with role-based access for barangay personnel, LGU personnel, and the technical superadmin.

It contains no business rules. It renders what `qualifil-backend` returns and calls the documented API. Contracts and architecture live in `qualifil-backend/docs/`.

**Stack:** React 19, Vite, TypeScript, Tailwind CSS, shadcn/ui, API client generated from the backend OpenAPI file.

## Modules

`shell` (auth, routing, guards), `barangay`, `lgu`, `superadmin`, `shared` (document viewer, messaging drawer, tables, audit viewer).

## Documentation

- `IMPLEMENTATION.md`: sprint roadmap
- `sprint/PROGRESS.md`, `sprint/SPRINT-XX.md`, `CHANGELOG.md`
- Backend docs: `qualifil-backend/docs/` (architecture, modules, security)

## Rules

- Hiding a button is never access control. The backend enforces permissions; the UI only reflects them.
- A `403` is handled gracefully and never retried silently.
- Contract changes arrive through the backend CHANGELOG (Contract section) and are applied here in the same integration milestone.