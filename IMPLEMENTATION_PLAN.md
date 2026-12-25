# Prioritized implementation plan

The employer expects 10–15 hours; all seven bonuses are requested by the applicant. Suggested allocation is illustrative, not a guarantee of coding time. Choose simpler reliable implementations over overengineering.

| Phase | Deliverable | Suggested effort |
|---|---|---|
| 1 | Workspace, package structure, DB migrations and seed | 1 hour |
| 2 | Auth, roles, security, and ownership tests | 1.5 hours |
| 3 | Reading CRUD and exact validation | 2 hours |
| 4 | Three reports and deterministic date/statistics tests | 1.5 hours |
| 5 | React forms, dashboard, reading history, report UI | 2 hours |
| 6 | Pagination, charts, Docker, frontend form tests | 2 hours |
| 7 | Redis caching, BullMQ worker, doctor assignment/report access | 2.5 hours |
| 8 | End-to-end verification, fixes, docs and demo assets | 2 hours |

## Core gates

- Gate A: Authentication, migrations, proper isolation and genuine tests.
- Gate B: Reading CRUD, DB constraints, all specified validations.
- Gate C: Reports including precise date boundaries and empty states.
- Gate D: Complete mandatory flow works in browser. Only then start bonuses.
- Gate E: All bonuses pass required acceptance tests, or clearly document any shortfall.
- Gate F: Clean install, build/tests, screenshots, README, and demo script verified.

## Workflow

1. Inspect existing folder; do not overwrite unrelated files.
2. Create DEVELOPMENT_PLAN.md with task status and evidence.
3. Commit real milestones as work is finished, without backdating.
4. Run app and tests frequently; fix defects before adding complexity.
5. Keep EMPLOYER_ASSIGNMENT_REQUIREMENTS.md authoritative.
6. Do not send/publish anything externally without the applicant's approval.
