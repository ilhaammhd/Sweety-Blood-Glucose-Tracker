# Sweety — Blood Glucose Tracker

Sweety is a React and Express application for recording glucose readings, reviewing date-based summaries, and sharing read-only records with an assigned doctor account. It is a personal tracking and visualization tool; it does not provide diagnosis or treatment recommendations.

## Features

- Patient registration and sign-in with bcrypt password hashes and an HTTP-only session cookie.
- Reading create, edit, delete, history filters and server-side pagination. History loads 20 records at a time as you scroll, with a manual “Load more” fallback when automatic scrolling is unavailable.
- Four permitted daily slots, 40–600 mg/dL integer validation, strict calendar dates, duplicate protection and a four-slot daily ceiling.
- Daily, month-to-date and previous-calendar-month reports with server-calculated min/max/average/count.
- Responsive dashboard, daily slot view, monthly average trend chart and reminder history.
- Patient-scoped Redis report cache with database fallback and invalidation after reading changes.
- Short-lived in-memory caching for successful GET pages and reports; mutations and account changes clear the cache.
- BullMQ reminder worker with a PostgreSQL uniqueness constraint for idempotent daily reminder records.
- Read-only doctor portal restricted to explicitly assigned patients.
- PostgreSQL migrations, fictional demo seed, Docker Compose and React Testing Library checks.

## Stack and structure

- `apps/web`: React 18, TypeScript, Vite, React Router, Recharts and Vitest/Testing Library.
- `apps/api`: Node.js, Express, TypeScript, PostgreSQL (`pg`), Zod, bcryptjs, JWT cookie sessions, Redis/ioredis and BullMQ.
- `apps/api/src/db/migrations`: versioned SQL schema. SQL is authoritative; the included `prisma/schema.prisma` is a tooling reference only.

```mermaid
flowchart LR
  Browser[React web app] -->|same-origin /api| Express[Express API]
  Express --> PostgreSQL[(PostgreSQL)]
  Express -. report cache .-> Redis[(Redis)]
  Scheduler[Reminder scheduler / worker] --> Redis
  Scheduler --> PostgreSQL
  Doctor[Assigned doctor] -->|read-only assigned records| Express
```

```mermaid
erDiagram
  USER ||--o{ READING : records
  USER ||--o{ REMINDER : receives
  USER ||--o{ DOCTOR_PATIENT_ASSIGNMENT : doctor
  USER ||--o{ DOCTOR_PATIENT_ASSIGNMENT : patient
  USER { uuid id PK string name string email string password_hash enum role }
  READING { uuid id PK uuid patient_id FK date reading_date enum slot int value }
  REMINDER { uuid id PK uuid patient_id FK date reminder_date string status }
  DOCTOR_PATIENT_ASSIGNMENT { uuid id PK uuid doctor_id FK uuid patient_id FK }
```

## Local setup

Prerequisites: Node.js 22+, npm, PostgreSQL 16+, and Redis 7+. Copy `.env.example` to `.env` and set a unique `JWT_SECRET`; keep `.env` private. The defaults are for local development only.

```sh
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Open `http://localhost:5173`. The API runs at `http://localhost:4000`; Vite proxies `/api` to it. The documented business calendar timezone is `Asia/Kolkata` and can be changed with `BUSINESS_TIMEZONE`.

### Fictional local demo accounts

Seeded only when you run the explicit seed command:

- Patient: `asha.patient@example.test`
- Doctor: `mira.doctor@example.test`

Before seeding, set `DEMO_PATIENT_PASSWORD` and `DEMO_DOCTOR_PASSWORD` to your own local values in the ignored `.env` file. The repository does not contain demo passwords. `ravi.patient@example.test` is seeded as an unassigned patient to demonstrate assignment boundaries. Seed readings are fictional.

### Docker Compose

```sh
docker compose up --build
```

Open `http://localhost:8080`. Compose starts PostgreSQL, Redis, the API, web server and worker, waits for healthy dependencies, and runs migrations on API startup. Seed demo data explicitly after startup:

```sh
docker compose exec api node apps/api/dist/db/seed.js
```

Compose requires private `POSTGRES_PASSWORD` and `JWT_SECRET` values in `.env`; keep that file local. Compose data persists in the `sweety_pgdata` volume. `docker compose down -v` removes the local database volume.

## Commands

```sh
npm run build       # TypeScript checks and production web/API bundles
npm test            # API date-range unit tests and React form interaction tests
npm run db:migrate  # apply SQL migrations
npm run db:seed     # insert/update fictional demo data
npm --workspace apps/api run worker -- --once 2026-12-25  # demo reminder job for an explicit date
```

The recurring worker uses `REMINDER_CRON` (default 20:00 each day) and `BUSINESS_TIMEZONE`. A reminder row is created for each patient with fewer than four readings for that calendar date. The date and patient unique constraint makes reruns idempotent. The worker does not send email or SMS.

## API

All endpoints use JSON `{ "data": ... }` success responses and `{ "error": { "code", "message" } }` errors. Authentication is an HTTP-only cookie. The API reference is at [`apps/api/openapi.yaml`](apps/api/openapi.yaml).

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public; patient only |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Public |
| GET | `/api/auth/me` | Signed in |
| GET, POST | `/api/readings` | Patient; GET supports `page`, `limit` (max 100), `from`, `to`, `slot`, `sort` |
| GET, PATCH, DELETE | `/api/readings/:id` | Owning patient |
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Patient |
| GET | `/api/reports/month-to-date?date=YYYY-MM-DD` | Patient |
| GET | `/api/reports/monthly?date=YYYY-MM-DD` | Patient |
| GET | `/api/reports/trends?date=YYYY-MM-DD` | Patient |
| GET | `/api/reminders` | Patient |
| GET | `/api/doctor/patients?search=...` | Doctor; assigned records only |
| GET | `/api/doctor/patients/:patientId` | Assigned doctor |
| GET | `/api/doctor/patients/:patientId/readings` | Assigned doctor |
| GET | `/api/doctor/patients/:patientId/reports?type=daily&date=...` | Assigned doctor |
| GET | `/api/health` | Public status |

## Database and access boundaries

The schema stores dates as PostgreSQL `DATE` and uses `Asia/Kolkata` as the default business timezone for “today” and the UI date. The reading enum and `(patient_id, reading_date, slot)` unique constraint prevent invalid slots and concurrent duplicate slots; values have a database check from 40 through 600. Authenticated patient IDs always come from the verified session, not request input. Doctor report access checks the assignment before accessing the patient-scoped report cache. Public registration cannot create doctors.

Redis failures are caught and reports fall back to PostgreSQL. Cached report keys include patient ID, report type and exact inclusive range. Reading mutations remove all report keys for that patient. Redis is optional for local API startup, but Docker Compose includes it.

## Verification status

This workspace run created the following tests:

- API calendar range unit tests for daily, MTD, previous-month year rollover and leap-year February: `apps/api/src/reports.test.ts`.
- React Testing Library checks for required/range/integer validation, valid submission and duplicate API errors: `apps/web/src/ReadingForm.test.tsx`.

**Current verification:** API and web TypeScript checks and the production build pass. `npm test` passes 16 tests: 4 report-date cases, 5 reading-form cases, 2 infinite-scroll cases, and 5 API-cache cases. A live API smoke flow through the Vite proxy passed login, create, edit, report, and delete. PostgreSQL migration and fictional seed passed on an isolated loopback-only local cluster. Redis is unavailable, and report fallback worked; Docker Compose syntax passes, but the Docker engine was unavailable for startup. Automated database-backed auth/ownership/concurrency and worker tests remain future work.

## Notes, assumptions and limitations

- PostgreSQL SQL migrations are the working schema mechanism; Prisma is not used at runtime.
- Doctor assignment provisioning is currently through the controlled fictional seed script; there is no public assignment administration UI or route.
- Reminder records are in-app logs. No external notification provider is configured.
- The API has focused date and form tests, but the full assignment matrix still needs database-backed integration tests for authentication, ownership, cache invalidation/fallback, worker idempotency and doctor denials.
- Secure cookies should use `COOKIE_SECURE=true` behind HTTPS in production. Set a strong secret, use managed database/Redis credentials, and review deployment controls before any shared deployment.
- More time would go to integration/E2E coverage, migration/seed rollback policy, operational observability and accessibility review with assistive technology.

## Demo recording outline (2–3 minutes)

1. Sign in with the fictional patient account and show today’s slots.
2. Add a reading; briefly show range and duplicate validation.
3. Filter history, use pagination, edit a reading and confirm a deletion.
4. Show daily, month-to-date and previous-month summaries and trend chart.
5. Sign in as the fictional doctor, open the assigned patient, and show read-only records. Mention the seeded unassigned patient cannot be opened.
6. Show the reminder log and point to the setup/test commands in this README.

## Applicant-controlled submission steps

The public repository is https://github.com/ilhaammhd/Sweety-Blood-Glucose-Tracker. Review the code and the unsent submission email before replying to Kenpath. See [submission summary](docs/SUBMISSION_SUMMARY.md) for the latest verification and remaining gaps, and [code quality review](docs/CODE_QUALITY_REVIEW.md) for the latest fixes. The screenshot PDF is a separate email attachment.
