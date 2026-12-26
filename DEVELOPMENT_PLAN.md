# Sweety development plan

## Code quality follow-up — 26 December 2026

- [x] Review existing source and authoritative requirements.
- [x] Fix edit routing, calendar serialization and browser cache invalidation races.
- [x] Remove unused dashboard work, cancel obsolete patient requests, and batch Redis invalidation.
- [x] Add regression coverage; all 16 tests and the production build pass.
- [x] Record findings and remaining verification gaps in `docs/CODE_QUALITY_REVIEW.md`.

## Workspace findings
- The workspace contains only the assessment brief and starter instructions; no application source exists.
- Node 24 and Docker are present. npm is installed but its PowerShell launcher is currently blocked by the environment pipe permission. Use `npm.cmd`/Node directly if possible.
- Git reports a parent/home-level repository context, so do not create or commit history until the repository root is verified. Preserve the supplied files.

## Execution plan
1. [x] Read all supplied requirements, matrix, plan, and submission checklist.
2. [x] Inspect workspace and record baseline in this plan.
3. [x] Create the React + TypeScript web app and Express + TypeScript API, PostgreSQL migrations, bcrypt auth, cookie sessions, validation, ownership/RBAC.
4. [x] Implement reading CRUD, pagination, exact report date math, and Redis-backed patient-scoped report caching.
5. [x] Implement BullMQ reminder generation and doctor assignment/access controls.
6. [x] Build responsive patient/doctor UI, charts, forms, reports, history, and reminders.
7. [ ] Add genuine backend and React Testing Library tests, Docker/CI, seed data, and OpenAPI documentation. Frontend/date tests, Docker/CI, seed and OpenAPI are present; database-backed backend integration tests remain incomplete.
8. [ ] Run migrations, seed, tests, builds, and app where dependencies/services permit; resolve failures. Local install/migration/seed, 12 tests, production build, and API smoke flow pass; Docker daemon/Redis and automated DB/worker integration tests remain unavailable.
9. [x] Finish README, traceability checklist, demo script, and actual verification report. Record unavailable services honestly.

## Status
Production build passes and `npm test` passes 12 tests. An API smoke flow verified login, reading create/edit, report calculation and delete through the Vite proxy. Local PostgreSQL migration/seed passed. Docker engine and Redis remain unavailable; automated database-backed auth/ownership/concurrency and worker tests plus full visual browser review remain. See `docs/VERIFICATION_REPORT.md` for evidence and gaps.
