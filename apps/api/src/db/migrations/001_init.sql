CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TYPE user_role AS ENUM ('PATIENT','DOCTOR');
CREATE TYPE reading_slot AS ENUM ('Morning (fasting)','After breakfast','After lunch','After dinner');
CREATE TABLE users(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL,email text NOT NULL UNIQUE,password_hash text NOT NULL,role user_role NOT NULL DEFAULT 'PATIENT',created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE readings(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),patient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,reading_date date NOT NULL,slot reading_slot NOT NULL,value integer NOT NULL CHECK(value BETWEEN 40 AND 600),created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE(patient_id,reading_date,slot));
CREATE INDEX readings_patient_date_idx ON readings(patient_id,reading_date DESC,slot);
CREATE TABLE doctor_patient_assignments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),doctor_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,patient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(doctor_id,patient_id),CHECK(doctor_id<>patient_id));
CREATE INDEX assignments_doctor_idx ON doctor_patient_assignments(doctor_id,patient_id);
CREATE TABLE reminders(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),patient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,reminder_date date NOT NULL,message text NOT NULL,status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','SENT','FAILED')),created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(patient_id,reminder_date));
