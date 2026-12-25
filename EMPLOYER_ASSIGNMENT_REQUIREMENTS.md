# Kenpath assessment — authoritative requirement summary

**Role:** Junior Full Stack Developer – JavaScript & AI  
**Project:** Sweety – Blood Glucose Tracker (MERN + PostgreSQL)  
**Assessment email received:** 25 December 2026  
**Deadline:** Monday, 28 December 2026 (3 days from receipt)  
**Expected effort:** 10–15 hours; designed for freshers.

Source: Kenpath Careers email, subject “Next Steps – Please submit the assessment.” Private email links and recipient details are intentionally omitted from this public copy.

This document paraphrases the employer's requirements. The explicit stack is Node.js + Express, PostgreSQL, React; despite the wording “MERN + PostgreSQL,” use PostgreSQL as the required database. MongoDB is not required. TypeScript, Prisma and other tools in the build prompt are additional proposals.

## Mandatory requirements

### 1. Sign up and log in

- Register with name, email and password; log in.
- Hash passwords with bcrypt rather than storing plaintext.
- Authenticated patients can access only their own readings.

### 2. Add, view, edit and delete readings

Each reading has a calendar date, one of four slots, and glucose value in mg/dL:
1. Morning (fasting)
2. After breakfast
3. After lunch
4. After dinner

| Rule | Example error |
|---|---|
| Value is required | Please enter a glucose value. |
| Value must be a whole number between 40 and 600 mg/dL inclusive | Value must be between 40 and 600 mg/dL. |
| One reading per slot per day | You already have an After lunch reading for this date. |
| Maximum four readings per day | You can add only 4 readings per day. |
| Date cannot be in the future | Date cannot be in the future. |

The UI must show clear validation errors.

### 3. Reports

Each report shows maximum, minimum, average rounded to one decimal place, and count of readings. A report with no readings displays a friendly empty state. Daily report additionally lists readings and slots.

| Report | Range | Example selected date: 15 October 2026 |
|---|---|---|
| Daily | Selected date only | 15 October 2026 |
| Month-to-date | First of selected month to selected date | 1–15 October 2026 |
| Monthly | Entire previous calendar month | 1–30 September 2026 |

## Seven optional bonus features (user requests all seven)

1. Pagination of GET /readings with page and limit (e.g. page=1&limit=20).
2. Monthly line chart, e.g. Recharts.
3. Docker Compose for PostgreSQL and application.
4. React Testing Library tests for reading form.
5. Redis report caching, invalidated after reading changes.
6. BullMQ background job, e.g. daily reminder log for patients with fewer than four readings.
7. Doctor role that can view reports of explicitly assigned patients.

These are bonus features in the employer email, not mandatory screening criteria. Build them after the required features work.

## Submission deliverables

- Public GitHub repository link with genuine regular commits.
- README: installation, database setup, running server, client and tests.
- .env.example listing required environment variables; no real secrets.
- Seed script creating a demo user and sample readings.
- Screenshots or a short 2–3 minute screen recording of the functioning app.
- Short README Notes section documenting assumptions and possible improvements.

Reply to the original Kenpath email with GitHub repository link and screenshots or video. Do not send anything until the applicant verifies it and approves submission.

Employer evaluation emphasis: functional features, clean/readable code, correct validation, and meaningful testing. A simple UI is acceptable. Document assumptions rather than getting stuck.
