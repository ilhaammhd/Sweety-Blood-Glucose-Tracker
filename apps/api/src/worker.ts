import './config';
import { Worker, Queue } from 'bullmq';
import Redis from 'ioredis';
import pg from 'pg';
import cron from 'node-cron';
const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const queue = new Queue('daily-reminders', { connection });
const dateToday = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: process.env.BUSINESS_TIMEZONE || 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
export async function generateReminders(date = dateToday()) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const { rows } = await c.query(
      "INSERT INTO reminders(patient_id,reminder_date,message) SELECT u.id,$1::date,'You have fewer than four readings recorded for this day.' FROM users u LEFT JOIN readings r ON r.patient_id=u.id AND r.reading_date=$1::date WHERE u.role='PATIENT' GROUP BY u.id HAVING count(r.id)<4 ON CONFLICT(patient_id,reminder_date) DO NOTHING RETURNING id",
      [date],
    );
    await c.query('COMMIT');
    return rows.length;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
new Worker(
  'daily-reminders',
  async (job) => ({ date: job.data.date, created: await generateReminders(job.data.date) }),
  { connection, settings: { backoffStrategy: () => 5000 } },
);
if (process.argv.includes('--once')) {
  const date = process.argv[process.argv.indexOf('--once') + 1];
  if (!date || !/^\d{4}-\d\d-\d\d$/.test(date))
    throw new Error('Usage: npm run worker -- --once YYYY-MM-DD');
  generateReminders(date)
    .then(async (n) => {
      console.log(`Reminder rows created: ${n}`);
      await queue.close();
      await pool.end();
      await connection.quit();
    })
    .catch((e) => {
      console.error('Reminder job failed:', e.message);
      process.exit(1);
    });
} else
  cron.schedule(
    process.env.REMINDER_CRON || '0 20 * * *',
    () =>
      queue.add(
        'generate-daily-reminders',
        { date: dateToday() },
        {
          jobId: `daily-reminder-${dateToday()}`,
          attempts: 5,
          backoff: { type: 'exponential', delay: 30_000 },
          removeOnComplete: 100,
          removeOnFail: 500,
        },
      ),
    { timezone: process.env.BUSINESS_TIMEZONE || 'Asia/Kolkata' },
  );
