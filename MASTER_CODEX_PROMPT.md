# MASTER DEVELOPMENT PROMPT — SWEETY

## 1. Objective

Act as a senior full-stack software engineer and build a complete, production-quality web application named **Sweety — Blood Glucose Tracker** for the Junior Full Stack Developer – JavaScript & AI assessment at Kenpath Technologies.

Build a fully functioning original application, not a static demo or UI prototype. Prioritize correctness, maintainability, security, clean architecture and meaningful automated testing. Read the accompanying employer requirements and checklists. First create DEVELOPMENT_PLAN.md and then immediately implement it. Complete the required features first, then all seven bonus features.

The assignment is due on 28 December 2026. The employer expects approximately 10–15 hours of work. Avoid unnecessary complexity and protect the required features from optional-feature regressions.

## 2. Technology stack

Employer-required stack: React, Node.js + Express, PostgreSQL, bcrypt.

Proposed frontend:
- React.js with Vite, TypeScript, Tailwind CSS.
- React Router, React Hook Form, Zod, TanStack Query and Recharts.

Proposed backend:
- Node.js, Express.js, TypeScript, REST API.
- bcrypt, JWT authentication with HTTP-only cookies, Zod.
- Prisma ORM with PostgreSQL.

Infrastructure:
- Redis caching, BullMQ background jobs.
- Docker and Docker Compose.

Testing:
- Vitest, Supertest, React Testing Library.
- Playwright for critical end-to-end flows if feasible without compromising core features.

Use stable mutually compatible versions; commit a lockfile. Avoid unnecessary dependencies. Document any justified simplification while retaining the employer-required stack.

## 3. Mandatory modules

### A. Authentication

Implement registration using name, email and password; login; logout; session persistence across refresh; protected routes; duplicate-email validation; meaningful generic authentication errors. Hash passwords with bcrypt; never store plaintext. Use JWT in HTTP-only cookies with secure flags suited to the environment, expiry, and CSRF protections for state-changing requests. Never store JWTs in localStorage. Verify token integrity and ownership on the server. Rate limit authentication. Public registration always creates a PATIENT; a caller cannot select privileged role. Doctors are provisioned through a controlled seed or authorized administrative process. Patients can access only their own readings, reports, profile and reminders.

### B. Blood glucose management

Patients can add, view, edit, delete and filter readings by date/time slot and view historical records.

Fields: unique ID, owning patient ID, calendar reading date, time slot, integer glucose value in mg/dL, created/updated timestamps.

Only permitted time slots: Morning (fasting), After breakfast, After lunch, After dinner.

Validate both frontend and backend:
- Glucose value is required; integer only, 40–600 mg/dL inclusive.
- Reading date must be valid and cannot be in the future.
- One reading per patient/date/time slot, maximum four readings per patient per day.
- Reject invalid slots; edits must satisfy the same requirements, without counting the current reading as a duplicate.
- Ownership is determined from auth, never trusted from request body.

Use a PostgreSQL composite unique constraint to prevent duplicates even in concurrent requests, enum or check constraint for the four valid slots, plus integer range constraint. Map conflicts to useful errors. Handle failed saves, disable duplicate submission while pending, and require confirmation before deletion.

Example user-visible errors:
- Please enter a glucose value.
- Value must be between 40 and 600 mg/dL.
- You already have an After lunch reading for this date.
- You can add only 4 readings per day.
- Date cannot be in the future.

Use strict YYYY-MM-DD calendar dates, not implicit UTC timestamps for date identity. Use a configurable, documented business timezone (default Asia/Kolkata for this assignment); use a DATE column, or Prisma @db.Date with explicit conversion. Keep the date picker, server checks, reporting and reminder scheduling aligned. Test timezone/date edges.

### C. Reports and analytics

Date selector with three report types:
- **Daily:** selected date, inclusive; show maximum, minimum, average rounded to one decimal, count and list of readings including slots.
- **Month-to-date:** first day of selected date's month through selected date, inclusive. Example selected date 15 Oct 2026 -> 1–15 Oct 2026.
- **Monthly:** entire previous calendar month relative to selected date. Example selected date 15 Oct 2026 -> 1–30 Sep 2026.

Show maximum, minimum, one-decimal average and count for all reports. For an empty range return count 0 and null stats, and display a friendly no-readings state, not misleading zeros. Correct leap years, January/December rollover, valid month lengths and inclusive boundaries. Server-side report calculations are authoritative. Always scope observations to a single authorized patient.

## 4. All seven official bonus features

### 1. Server-side pagination
GET /api/readings?page=1&limit=20 (document API prefix; also expose GET /readings if necessary for examiner expectations). Return items, total records, current page, page size, total pages, previous/next controls. Date/slot filters, ascending/descending sorting, deterministic tie-breaker, positive integer limits and max 100. Update pagination when filters change.

### 2. Interactive charts
Use Recharts: monthly line chart, daily readings, average trend and slot distribution. Include unit labels, accessible tooltips, responsive container, loading and empty states. Gaps in data must not imply fabricated readings. Avoid diagnostic thresholds or medical advice; this is a recording/visualization application.

### 3. Docker deployment
Create frontend/backend Dockerfiles, .dockerignore, Docker Compose for web, API, PostgreSQL, Redis and BullMQ worker. Provide persistent DB volume, health checks, environment settings, reliable service startup and migrations. Support `docker compose up --build`. Expose the web app at a documented port using same-origin API proxy if practical. Seed explicitly with a documented command rather than silently reseeding on every boot. Ensure a clean-clone setup is reproducible.

### 4. Frontend testing
Vitest and React Testing Library: authentication forms, reading form, required/integer/range validations, invalid future date, duplicate error, edit/delete, report view, loading and empty states, pagination, protected routes and roles. Include meaningful interaction tests, not only snapshots.

### 5. Redis caching
Cache reports using patient-specific, report-type and date-range-specific keys with configurable TTL. Invalidate affected caches on every create/update/delete (old and new ranges on edit). A per-patient version or patient-scoped key strategy may be used. Never expose one patient's cached results to another or cache before authorizing. Handle Redis unavailability gracefully: fall back to direct database reads; fail safely with bounded timeouts; document the behavior.

### 6. BullMQ background reminders
Daily scheduled job for patients with fewer than four readings for the relevant day. Configurable schedule and timezone; retries with exponential backoff; track failures. Idempotency with unique patient + date in DB and stable job IDs. Run an independent worker; on repeats do not duplicate reminder rows. Store reminder log in PostgreSQL, optionally display in-app reminders. No external paid SMS or email dependency. Provide a safe local demo command to trigger job for a specified fictional date, without exposing it publicly. Document scheduling semantics.

### 7. Doctor role
Dedicated doctor dashboard: assigned patients, patient detail, reading history and daily/month-to-date/previous-month reports with search. Doctor can only read expressly assigned patients. Cannot modify/delete patient readings, access unassigned patients, self-grant admin permissions, or access other doctors' assignments. Seed fictional doctors/assignments for demonstration. Enforce roles and assignment checks at every API/data access boundary, including cached reports.

## 5. Original UI design

Create a premium professional accessible healthcare dashboard with original branding; white/soft neutrals with emerald or teal accent, optional dark mode. Modern clean typography, responsive desktop/tablet/mobile layouts, clear navigation and collapsible desktop sidebar. Provide keyboard navigation, focus indicators, labeled fields, contrast, loading skeletons, actionable errors, toast notifications and confirmation dialog before deletion. Respect reduced-motion preferences. No fake statistics or unused decorative UI.

Patient pages: login, registration, dashboard, add reading, reading history, edit reading, analytics/reports, reminders, profile/settings (only implement meaningful existing settings). Dashboard shows today's real readings with four slots, reading count, average, recent history, and monthly trend.

Doctor pages: doctor dashboard, assigned patients, patient details, reading history and reports. Include role-specific navigation and denied/unauthorized states. Use reusable components. Design for mobile as well as desktop.

## 6. Database architecture

Normalized PostgreSQL schema via Prisma:
- User: id, name, normalized unique email, passwordHash, role (PATIENT/DOCTOR), createdAt, updatedAt.
- GlucoseReading: id, patientId FK, readingDate DATE, timeSlot enum, glucoseValue integer, createdAt, updatedAt. Unique (patientId, readingDate, timeSlot), enforce glucose range 40–600 at DB level and service validation.
- DoctorPatientAssignment: id, doctorId FK, patientId FK, createdAt. Unique pair. Validate that doctor and patient have matching roles; use controlled assignment.
- Reminder: id, patientId FK, reminderDate DATE, message, status, createdAt. Unique patientId/reminderDate for daily reminder.

Add FK constraints, efficient patient/date and assignment indexes, deliberate deletion behavior, and reproducible migrations. Protect data integrity and test transaction/concurrency behavior.

## 7. REST API

Authentication:
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me

Readings:
- GET /api/readings
- POST /api/readings
- GET /api/readings/:id
- PATCH /api/readings/:id
- DELETE /api/readings/:id

Reports:
- GET /api/reports/daily?date=YYYY-MM-DD
- GET /api/reports/month-to-date?date=YYYY-MM-DD
- GET /api/reports/monthly?date=YYYY-MM-DD
- GET /api/reports/trends

Reminder:
- GET /api/reminders

Doctor:
- GET /api/doctor/patients
- GET /api/doctor/patients/:patientId
- GET /api/doctor/patients/:patientId/readings
- GET /api/doctor/patients/:patientId/reports?type=daily|month-to-date|monthly&date=YYYY-MM-DD

System:
- GET /api/health

Use consistent JSON response shape, correct HTTP codes, centralized sanitized error handling, query/body validation, authentication and authorization middleware, and predictable error codes. Generate OpenAPI documentation with Swagger UI or static API spec. When route design differs, update tests and documentation.

## 8. Suggested clean monorepo

```
sweety-glucose-tracker/
├── apps/
│   ├── web/
│   │   └── src/
│   │       ├── components/
│   │       ├── pages/
│   │       ├── features/
│   │       ├── hooks/
│   │       ├── services/
│   │       ├── layouts/
│   │       ├── types/
│   │       └── tests/
│   └── api/
│       ├── src/
│       │   ├── config/
│       │   ├── controllers/
│       │   ├── services/
│       │   ├── repositories/
│       │   ├── routes/
│       │   ├── middlewares/
│       │   ├── validators/
│       │   ├── cache/
│       │   ├── queues/
│       │   ├── workers/
│       │   ├── utils/
│       │   └── tests/
│       └── prisma/
│           ├── schema.prisma
│           ├── migrations/
│           └── seed.ts
├── packages/shared/
├── docs/
├── screenshots/
├── .github/workflows/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Use shared types/validation where helpful; avoid needless abstractions. No microservices or Kubernetes. Use consistent code style and practical npm scripts.

## 9. Security and privacy

bcrypt, secure HTTP-only cookies, CSRF protection, same-origin or correctly scoped CORS, Helmet, auth rate limiting, ownership checks, RBAC, validated inputs, verified config, safe parameterized ORM queries, error sanitization, log redaction. Protect against mass assignment and insecure direct object references. Do not expose real patient information, API keys, passwords, JWTs or environment secrets in repository, logs, screenshots, seed data or public demo. Only fictional demo data. This is for tracking, not diagnosis or medical recommendations. Avoid claiming compliance with healthcare regulatory regimes without actual evidence.

## 10. Seed data

Controlled reproducible seed script with two fictional patient accounts, one fictional doctor, one assigned / one unassigned patient, readings across several days and months, fewer-than-four-reading days, example reminder rows. Document demo credentials clearly as fictional and local/demo only. Do not overwrite real user data or reseed production automatically. Make seed idempotent or document clean-DB behavior.

## 11. Backend testing

Use isolated test database. Test registration/login/logout, duplicate emails, incorrect credentials, bcrypt hash, protected routes, reading CRUD, duplicate slot, max four, integer/range/future dates, invalid slots, concurrent duplicate attempts, edits, cross-patient access, all report ranges, one-decimal rounding, empty dataset, leap year/month and year rollover, pagination filtering/sorting, cache hit/invalidation/user isolation and fallback, reminder generation/deduplication, doctor's assigned and unassigned permissions (including direct ID attempts and write attempts), privilege-escalation rejection.

Include frontend form tests and end-to-end sign-in -> create -> report -> edit -> delete workflow. Headless tests must use fictional data and separate configured test services. Never run destructive tests against a real database.

## 12. CI/CD and code quality

GitHub Actions: install via lockfile, lint, format check, TypeScript check, relevant DB/Redis service setup, backend/frontend tests, production builds and appropriate critical end-to-end test. Use clear names, focused components, modular services, documentation for setup and assumptions. Test meaningful user behavior, no fake test results or padding coverage.

## 13. Documentation and submission prep

README: overview, feature list, stack, architecture diagram (Mermaid), ER diagram, repository structure, prerequisites, local installation, Docker startup, environment/configuration, migration and seed commands, demo account details, API endpoint documentation, test commands, screenshots, assumptions, actual limitations, design tradeoffs, and improvements with more time. Add docs/ASSIGNMENT_CHECKLIST.md tracing each mandatory and bonus feature to concrete implementation and tests. Add short demo script for 2–3 minute recording.

Create genuine screenshots only after running the application. Verify README startup instructions from a clean environment if possible. Prepare files and draft reply, but do not publish the repo, send the assignment or fabricate commits. Applicant must review and understand code and comply with assessment rules.

## 14. Execution phases

1. Inspect workspace; initialize Git where appropriate; create DEVELOPMENT_PLAN.md.
2. Set up repository, PostgreSQL, Prisma migration and seed.
3. Implement authentication, authorization, and backend tests.
4. Implement reading CRUD and all required validation; test concurrent duplicate prevention.
5. Implement three required report types and exact date/math logic.
6. Finish responsive React forms, dashboard and core reports. Verify mandatory end-to-end flow.
7. Implement pagination and charts.
8. Implement Redis caching and reliable invalidation.
9. Implement BullMQ reminder worker with log and dedupe.
10. Implement doctor assignment permissions and UI.
11. Add frontend/integration/critical E2E tests.
12. Configure Docker and CI; run actual build/tests.
13. Inspect UI on desktop and mobile; fix defects.
14. Finalize README, traceability, demo script and screenshots. Generate final verification report.

Make genuine milestone commits as features are completed. Do not impersonate prior independent work or backdate or manufacture a commit history. If Git is unavailable, report it. Do not publish without approval.

## 15. Definition of done

Application runs successfully and all mandatory behaviors verified; all seven bonuses implemented and tested; no broken routes, dead controls or placeholders; migrations and seed work; auth and RBAC verified; real tests pass; production build succeeds; Docker Compose starts required services; desktop and mobile UI usable; documentation and checklist complete.

Final response must report:
- Implemented features and exact acceptance status.
- Actual test/build commands and results (no unrun tests marked passing).
- Startup and demo account information.
- Known bugs, limits, assumptions and tradeoffs.
- Files/screenshots generated.
- Remaining applicant-controlled steps for public GitHub repository, recording and submission.

Start now. Inspect this workspace, create DEVELOPMENT_PLAN.md and immediately execute it. Do not stop after planning or scaffolding. Prioritize mandatory functionality, correct validation, authorization, testing and reliability over visual flourish.
