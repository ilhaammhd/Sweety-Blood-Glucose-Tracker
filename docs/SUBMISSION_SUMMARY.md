# Submission summary

Repository: https://github.com/ilhaammhd/Sweety-Blood-Glucose-Tracker

## Latest review — 26 December 2026

The latest changes fix edit-route IDs, preserve database calendar dates in API responses, prevent stale requests from refilling the browser cache after account changes or writes, bound cache memory, cancel obsolete patient requests, remove an unused dashboard request, and use batched Redis scans.

`npm test` passed all 16 tests (4 API calendar cases and 12 frontend cases). `npm run build` passed the API and frontend TypeScript checks and production build. The API build was repeated successfully after the Redis change. Detailed evidence and limitations are in CODE_QUALITY_REVIEW.md.

## Submission files

- README.md: installation, database setup, commands, assumptions and limitations.
- .env.example: configuration names and local placeholders; supply private values locally.
- Sweety-Submission.zip: source and documentation, excluding dependencies, builds, local database files, private environment files and the archive itself.
- Separate email attachment Sweety-Demo-Screenshots.pdf: five pages covering Overview, history, reports and reminders. Captured from the running app before the latest review; these images do not verify the fixes.
- Reply draft in the original employer email thread: repository link and screenshot PDF, pending applicant review and sending.

## Known verification gaps

Redis and Docker startup were unavailable in the recorded local environment. Automated database-backed auth, ownership, concurrency, doctor permissions and reminder integration coverage remain incomplete. The passing unit and frontend tests do not establish that the full acceptance matrix passes. Review the code and limitations before submitting.
