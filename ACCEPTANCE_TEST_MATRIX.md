# Acceptance test matrix

Use this as the verification source. Mark each item PASS, FAIL, or NOT RUN and add actual test/file reference. Do not mark unverified behavior PASS.

| ID | Priority | Scenario | Expected behavior |
|---|---|---|---|
| M01 | Required | Register valid name/email/password | Patient created; password hashed |
| M02 | Required | Duplicate email, normalized capitalization | Rejected without duplicate account |
| M03 | Required | Login/logout; refresh session | Correct login, persistent authorized session, logout blocks routes |
| M04 | Required | User A attempts direct reads/edits/deletes of User B | Denied by backend, no information leakage |
| M05 | Required | Add each of four slots for same day | Four separate readings saved |
| M06 | Required | Missing glucose value | Clear validation error |
| M07 | Required | Values 39, 601, 40.5 or non-numeric | Rejected; 40 and 600 accepted |
| M08 | Required | Future date or invalid calendar date | Rejected |
| M09 | Required | Duplicate date/slot including concurrent requests | Only one inserted; clear error |
| M10 | Required | Fifth attempted reading or invalid slot | Rejected; database cannot store >4 unique valid slots |
| M11 | Required | View and filter reading history | Correct user records and date/slot |
| M12 | Required | Edit value without changing slot | Update succeeds, no self-duplicate |
| M13 | Required | Edit into existing date/slot | Rejected; prior data unchanged |
| M14 | Required | Delete reading | Confirmed removal; report refreshed |
| M15 | Required | Daily report with 80, 100, 105 | min 80, max 105, avg 95.0, count 3; slots listed |
| M16 | Required | Average of 80, 100, 101 | Average 93.7 |
| M17 | Required | MTD date 2026-10-15 | Inclusive Oct 1–15 only |
| M18 | Required | Monthly date 2026-10-15 | Inclusive Sep 1–30 only |
| M19 | Required | Monthly date 2027-01-15 | Dec 1–31, 2026 |
| M20 | Required | Leap-year monthly date 2028-03-01 | Feb 1–29, 2028 |
| M21 | Required | No readings in requested range | Count 0, null stats, friendly empty state |
| M22 | Required | Date handling across timezone boundary | Same documented calendar date throughout |
| M23 | Required | Invalid values submitted through direct API | Server rejects regardless of UI |
| B01 | Bonus 1 | Pagination page=1&limit=20 | Correct page metadata, filtered totals, stable ordering |
| B02 | Bonus 1 | Invalid/huge page and limit | Rejected or bounded by documented rules |
| B03 | Bonus 2 | Monthly trend chart with sparse data | Actual data, units, clear gaps/empty states |
| B04 | Bonus 3 | Docker compose up --build from clean clone | App, DB, Redis and worker healthy; documented migrations |
| B05 | Bonus 4 | React Testing Library form tests | Meaningful validation and submission tests pass |
| B06 | Bonus 5 | Repeat report read with Redis | Safe patient-scoped cache hit |
| B07 | Bonus 5 | Create/edit/delete reading | Cache invalidated for current/old affected ranges |
| B08 | Bonus 5 | Redis unavailable | Database report fallback; no cross-user data |
| B09 | Bonus 6 | Daily worker for patient with 0–3 readings | One reminder log |
| B10 | Bonus 6 | Daily worker for patient with 4 readings | No reminder log |
| B11 | Bonus 6 | Run reminder job twice / retry | No duplicate logs |
| B12 | Bonus 7 | Doctor lists assigned patients | Only explicit assignments returned |
| B13 | Bonus 7 | Doctor reads assigned patient's report | Succeeds |
| B14 | Bonus 7 | Doctor guesses unassigned patient's ID | Denied including report cache and history |
| B15 | Bonus 7 | Doctor tries to edit/delete a reading | Denied |
| B16 | Bonus 7 | Registration request includes DOCTOR role | Rejected or ignored; account remains patient |
| Q01 | Quality | Run lint, typecheck, build, tests | Real command results recorded |
| Q02 | Quality | Mobile + desktop interaction | Functional layouts, accessible forms, no dead controls |
| Q03 | Quality | Check repo for secrets, real patient data | None; only fictional demo seeds |
| Q04 | Quality | Run documented install/seed | Reproducible local setup |
| Q05 | Quality | Review README assumptions and next steps | Clear, honest, covers requirements |
