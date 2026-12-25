import '../config';
import bcrypt from 'bcryptjs';
import pg from 'pg';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
async function main() {
  const patientPass = process.env.DEMO_PATIENT_PASSWORD,
    doctorPass = process.env.DEMO_DOCTOR_PASSWORD;
  if (!patientPass || !doctorPass) {
    throw new Error(
      'Set DEMO_PATIENT_PASSWORD and DEMO_DOCTOR_PASSWORD in your local .env before seeding.',
    );
  }
  const pHash = await bcrypt.hash(patientPass, 12),
    dHash = await bcrypt.hash(doctorPass, 12);
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const p = await c.query(
      "INSERT INTO users(name,email,password_hash,role) VALUES('Asha Demo','asha.patient@example.test',$1,'PATIENT') ON CONFLICT(email) DO UPDATE SET name=excluded.name RETURNING id",
      [pHash],
    );
    const p2 = await c.query(
      "INSERT INTO users(name,email,password_hash,role) VALUES('Ravi Sample','ravi.patient@example.test',$1,'PATIENT') ON CONFLICT(email) DO UPDATE SET name=excluded.name RETURNING id",
      [pHash],
    );
    const d = await c.query(
      "INSERT INTO users(name,email,password_hash,role) VALUES('Dr. Mira Demo','mira.doctor@example.test',$1,'DOCTOR') ON CONFLICT(email) DO UPDATE SET name=excluded.name RETURNING id",
      [dHash],
    );
    await c.query(
      'INSERT INTO doctor_patient_assignments(doctor_id,patient_id) VALUES($1,$2) ON CONFLICT DO NOTHING',
      [d.rows[0].id, p.rows[0].id],
    );
    for (const [date, slot, value] of [
      ['2026-12-21', 'Morning (fasting)', 96],
      ['2026-12-22', 'After breakfast', 132],
      ['2026-12-23', 'Morning (fasting)', 101],
      ['2026-12-24', 'After dinner', 118],
    ])
      await c.query(
        'INSERT INTO readings(patient_id,reading_date,slot,value) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',
        [p.rows[0].id, date, slot, value],
      );
    await c.query(
      'INSERT INTO reminders(patient_id,reminder_date,message) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
      [p2.rows[0].id, '2026-12-24', 'You have fewer than four readings recorded for this day.'],
    );
    await c.query('COMMIT');
    console.log(
      'Seeded fictional local demo accounts: asha.patient@example.test and mira.doctor@example.test.',
    );
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
}
main().catch((e) => {
  console.error('Seed failed:', e.message);
  process.exit(1);
});
