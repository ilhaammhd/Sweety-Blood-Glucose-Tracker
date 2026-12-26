# Requirement traceability and current status

Status reflects source implementation and latest local checks. The date-range and frontend test suites pass: 16 tests total. Database integration checks remain incomplete.

| ID | Requirement | Implementation evidence | Verification |
|---|---|---|---|
| M01 | Register patient and bcrypt hash | `apps/api/src/app.ts` register handler | NOT RUN; no auth integration test yet |
| M02 | Normalized unique email | SQL unique email and `lower(email)` insert | NOT RUN |
| M03 | Login/logout/persistent cookie | auth routes and 12-hour HTTP-only cookie | NOT RUN |
| M04 | Patient ownership | reading queries scoped by session patient ID | NOT RUN |
| M05–M10 | Reading slots, CRUD, validation, duplicate and limit | `readingSchema`, CRUD routes, SQL enum/check/unique constraint | NOT RUN |
| M11–M14 | History filters, pagination, edit/delete | `GET /api/readings`, reading routes, `History` and `ReadingForm` | form and scroll tests PASS; API integration tests not added |
| M15–M21 | Daily/MTD/monthly reports and empty data | report routes and `getReportRange`; dashboard/report components | date unit tests PASS; automated DB calculations NOT RUN |
| M22 | Calendar timezone | `BUSINESS_TIMEZONE`, SQL DATE, UI timezone | NOT RUN |
| M23 | Server-side validation | Zod schemas and central error response | NOT RUN |
| B01 | Pagination | `GET /api/readings`, filters, stable ordering and page metadata | API flow smoke PASS; scroll component tests PASS |
| B02 | Bound invalid page/limit | `parsePage` max limit 100 | NOT RUN |
| B03 | Monthly chart | Trends endpoint and Recharts line chart | NOT RUN |
| B04 | Docker services | compose includes web/API/Postgres/Redis/worker | `docker compose config` PASS; startup NOT RUN |
| B05 | RTL reading form tests | `apps/web/src/ReadingForm.test.tsx` | PASS: 5 tests |
| B05a | Infinite scroll/load more behavior | `apps/web/src/pages/ReadingHistory.test.tsx` | PASS: 2 tests |
| B05b | Client GET cache/invalidation | `apps/web/src/api.test.ts` | PASS: 2 tests |
| B06–B08 | Redis cache, invalidation, fallback | patient/type/range cache key; mutation invalidation; caught Redis errors | NOT RUN |
| B09–B11 | Reminder job and dedupe | BullMQ scheduler/worker, unique reminder DB row, `--once` command | NOT RUN |
| B12–B16 | Doctor assignment and read-only role | doctor routes check assignments; role middleware; controlled seed | NOT RUN |
| Q01 | Build/tests | package scripts and CI workflow | API/web production build PASS; 16 tests PASS |
| Q02 | Responsive/accessibility UI | responsive CSS, labels, semantic controls, reduced motion | NOT RUN in browser |
| Q03 | No real patient credentials/data | `.test` fictional seed accounts only | Source reviewed; no automated secret scan run |
| Q04 | Reproducible install/seed | package scripts and README commands | Local npm install, migration, and fictional seed PASS; Docker startup NOT RUN |
| Q05 | Notes/improvements | README notes section | Present |

## Known incomplete verification

- `package-lock.json` was generated after npm dependency installation completed.
- Backend integration tests for auth, reading ownership/concurrency, Redis and BullMQ/doctor permissions have not been written in this pass.
- A separate five-page PDF captures Overview, history, reports and reminders. It was captured before the latest code review and is not regression-test evidence.
- Repository updates use the GitHub connector because this workspace inherits an unrelated parent Git repository.
