import './config';
import express, { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import pg from 'pg';
import Redis from 'ioredis';
import { randomBytes } from 'node:crypto';
import { getReportRange, validCalendarDate } from './reports';

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const configuredSecret = process.env.JWT_SECRET;
if (process.env.NODE_ENV === 'production' && !configuredSecret) {
  throw new Error('JWT_SECRET must be set in production.');
}
const secret = configuredSecret || randomBytes(32).toString('hex');
export const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  connectTimeout: 800,
});
const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: process.env.WEB_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '32kb' }));
app.use(cookieParser());
type AuthedRequest = Request & {
  user?: { id: string; role: 'PATIENT' | 'DOCTOR'; name: string; email: string };
};
const fail = (status: number, code: string, message: string) =>
  Object.assign(new Error(message), { status, code });
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
app.use((req: Request, _res: Response, next: NextFunction) => {
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
    const origin = req.get('origin');
    if (origin && origin !== (process.env.WEB_ORIGIN || 'http://localhost:5173'))
      return next(fail(403, 'CSRF_REJECTED', 'Request origin is not allowed.'));
  }
  next();
});
const authLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});
function auth(req: AuthedRequest, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.sweety_session;
    if (!token) throw fail(401, 'AUTH_REQUIRED', 'Please sign in.');
    req.user = jwt.verify(token, secret) as AuthedRequest['user'];
    next();
  } catch (e) {
    next((e as any).status ? e : fail(401, 'AUTH_REQUIRED', 'Please sign in.'));
  }
}
function role(...roles: Array<'PATIENT' | 'DOCTOR'>) {
  return (req: AuthedRequest, _res: Response, next: NextFunction) =>
    req.user && roles.includes(req.user.role)
      ? next()
      : next(fail(403, 'FORBIDDEN', 'You do not have access to this action.'));
}
const validDate = validCalendarDate;
const slots = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'] as const;
const readingSchema = z.object({
  readingDate: z.string().refine(validDate, 'Date must be a valid YYYY-MM-DD date.'),
  slot: z.enum(slots),
  value: z
    .number({ required_error: 'Please enter a glucose value.' })
    .int('Value must be a whole number.')
    .min(40, 'Value must be between 40 and 600 mg/dL.')
    .max(600, 'Value must be between 40 and 600 mg/dL.'),
});
function today() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: process.env.BUSINESS_TIMEZONE || 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}
function parsePage(v: unknown, def: number, max: number) {
  if (v === undefined) return def;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > max)
    throw fail(400, 'INVALID_QUERY', `Value must be an integer from 1 to ${max}.`);
  return n;
}
const success = (res: Response, data: unknown, status = 200) => res.status(status).json({ data });
const ensureDoctorAssignment = async (doctorId: string, patientId: string) => {
  const r = await pool.query(
    'SELECT 1 FROM doctor_patient_assignments WHERE doctor_id=$1 AND patient_id=$2',
    [doctorId, patientId],
  );
  if (!r.rowCount) throw fail(404, 'PATIENT_NOT_FOUND', 'Assigned patient not found.');
};
async function makeReport(patientId: string, type: string, date: string) {
  let start: string, end: string;
  try {
    [start, end] = getReportRange(type, date);
  } catch (e) {
    throw fail(
      (e as any).status || 400,
      (e as any).code || 'INVALID_REPORT',
      'Invalid report request.',
    );
  }
  const key = `report:v1:${patientId}:${type}:${start}:${end}`;
  try {
    await redis.connect().catch(() => {});
    const cached = await redis.get(key);
    if (cached) return JSON.parse(cached);
  } catch {}
  const [stats, readings] = await Promise.all([
    pool.query(
      'SELECT count(*)::int AS count,min(value)::int AS minimum,max(value)::int AS maximum,round(avg(value)::numeric,1)::float AS average FROM readings WHERE patient_id=$1 AND reading_date BETWEEN $2::date AND $3::date',
      [patientId, start, end],
    ),
    type === 'daily'
      ? pool.query(
          'SELECT id,reading_date::text AS "readingDate",slot,value FROM readings WHERE patient_id=$1 AND reading_date=$2::date ORDER BY slot',
          [patientId, start],
        )
      : Promise.resolve({ rows: [] }),
  ]);
  const s = stats.rows[0];
  const result = {
    type,
    date,
    startDate: start,
    endDate: end,
    count: s.count,
    minimum: s.minimum,
    maximum: s.maximum,
    average: s.average,
    readings: readings.rows,
  };
  try {
    await redis.set(
      key,
      JSON.stringify(result),
      'EX',
      Number(process.env.REPORT_CACHE_TTL_SECONDS) || 300,
    );
  } catch {}
  return result;
}
async function invalidateReports(patientId: string) {
  try {
    await redis.connect().catch(() => {});
    // Scan in batches so invalidating one patient's reports does not block Redis.
    let cursor = '0';
    do {
      const [nextCursor, keys] = await redis.scan(
        cursor,
        'MATCH',
        `report:v1:${patientId}:*`,
        'COUNT',
        100,
      );
      cursor = nextCursor;
      if (keys.length) await redis.del(...keys);
    } while (cursor !== '0');
  } catch {}
}
app.get('/api/health', async (_req, res) => {
  let database = 'ok',
    cache = 'ok';
  try {
    await pool.query('SELECT 1');
  } catch {
    database = 'unavailable';
  }
  try {
    await redis.connect().catch(() => {});
    await redis.ping();
  } catch {
    cache = 'unavailable';
  }
  return res
    .status(database === 'ok' ? 200 : 503)
    .json({ data: { status: database === 'ok' ? 'ok' : 'degraded', database, cache } });
});
app.post('/api/auth/register', authLimit, async (req, res, next) => {
  try {
    const input = z
      .object({
        name: z.string().trim().min(1).max(100),
        email: z.string().trim().email().max(254),
        password: z.string().min(10).max(128),
      })
      .parse(req.body);
    if (req.body.role !== undefined && req.body.role !== 'PATIENT')
      throw fail(400, 'INVALID_ROLE', 'Public registration creates patient accounts only.');
    const hash = await bcrypt.hash(input.password, 12);
    const { rows } = await pool.query(
      "INSERT INTO users(name,email,password_hash,role) VALUES($1,lower($2),$3,'PATIENT') RETURNING id,name,email,role",
      [input.name, input.email, hash],
    );
    return success(res, { user: rows[0] }, 201);
  } catch (e: any) {
    if (e.code === '23505')
      return next(fail(409, 'EMAIL_IN_USE', 'An account with this email already exists.'));
    next(e);
  }
});
app.post('/api/auth/login', authLimit, async (req, res, next) => {
  try {
    const input = z
      .object({ email: z.string().email(), password: z.string().min(1) })
      .parse(req.body);
    const { rows } = await pool.query(
      'SELECT id,name,email,role,password_hash FROM users WHERE email=lower($1)',
      [input.email],
    );
    const user = rows[0];
    if (!user || !(await bcrypt.compare(input.password, user.password_hash)))
      throw fail(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      secret,
      { expiresIn: '12h' },
    );
    res.cookie('sweety_session', token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.COOKIE_SECURE === 'true',
      maxAge: 12 * 60 * 60_000,
      path: '/',
    });
    return success(res, {
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (e) {
    next(e);
  }
});
app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie('sweety_session', {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
  });
  return success(res, { loggedOut: true });
});
app.get('/api/auth/me', auth, (req: AuthedRequest, res) => success(res, { user: req.user }));
app.get(
  ['/api/readings', '/readings'],
  auth,
  role('PATIENT'),
  async (req: AuthedRequest, res, next) => {
    try {
      const page = parsePage(req.query.page, 1, 1_000_000),
        limit = parsePage(req.query.limit, 20, 100);
      const sort = req.query.sort === 'asc' ? 'ASC' : 'DESC';
      if (req.query.sort !== undefined && !['asc', 'desc'].includes(String(req.query.sort)))
        throw fail(400, 'INVALID_QUERY', 'sort must be asc or desc.');
      const params: any[] = [req.user!.id];
      let where = 'patient_id=$1';
      if (req.query.from) {
        if (!validDate(req.query.from)) throw fail(400, 'INVALID_DATE', 'Invalid from date.');
        params.push(req.query.from);
        where += ` AND reading_date >= $${params.length}::date`;
      }
      if (req.query.to) {
        if (!validDate(req.query.to)) throw fail(400, 'INVALID_DATE', 'Invalid to date.');
        params.push(req.query.to);
        where += ` AND reading_date <= $${params.length}::date`;
      }
      if (req.query.slot) {
        if (!slots.includes(String(req.query.slot) as any))
          throw fail(400, 'INVALID_SLOT', 'Invalid time slot.');
        params.push(req.query.slot);
        where += ` AND slot=$${params.length}`;
      }
      const count = await pool.query(
        `SELECT count(*)::int AS total FROM readings WHERE ${where}`,
        params,
      );
      params.push(limit, (page - 1) * limit);
      const items = await pool.query(
        `SELECT id,reading_date::text AS "readingDate",slot,value,created_at AS "createdAt",updated_at AS "updatedAt" FROM readings WHERE ${where} ORDER BY reading_date ${sort},slot ${sort},id ASC LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params,
      );
      return success(res, {
        items: items.rows,
        total: count.rows[0].total,
        page,
        limit,
        totalPages: Math.ceil(count.rows[0].total / limit),
        hasPrevious: page > 1,
        hasNext: page < Math.ceil(count.rows[0].total / limit),
      });
    } catch (e) {
      next(e);
    }
  },
);
app.post('/api/readings', auth, role('PATIENT'), async (req: AuthedRequest, res, next) => {
  try {
    const input = readingSchema.parse(req.body);
    if (input.readingDate > today())
      throw fail(400, 'FUTURE_DATE', 'Date cannot be in the future.');
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      const n = await c.query(
        'SELECT count(*)::int AS count FROM readings WHERE patient_id=$1 AND reading_date=$2::date',
        [req.user!.id, input.readingDate],
      );
      if (n.rows[0].count >= 4)
        throw fail(400, 'DAILY_LIMIT', 'You can add only 4 readings per day.');
      const { rows } = await c.query(
        'INSERT INTO readings(patient_id,reading_date,slot,value) VALUES($1,$2::date,$3,$4) RETURNING id,reading_date::text AS "readingDate",slot,value',
        [req.user!.id, input.readingDate, input.slot, input.value],
      );
      await c.query('COMMIT');
      await invalidateReports(req.user!.id);
      return success(res, rows[0], 201);
    } catch (e: any) {
      await c.query('ROLLBACK');
      if (e.code === '23505')
        return next(
          fail(409, 'DUPLICATE_READING', `You already have a ${input.slot} reading for this date.`),
        );
      throw e;
    } finally {
      c.release();
    }
  } catch (e) {
    next(e);
  }
});
app.get('/api/readings/:id', auth, role('PATIENT'), async (req: AuthedRequest, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id,reading_date::text AS "readingDate",slot,value FROM readings WHERE id=$1 AND patient_id=$2',
      [req.params.id, req.user!.id],
    );
    if (!rows[0]) throw fail(404, 'READING_NOT_FOUND', 'Reading not found.');
    return success(res, rows[0]);
  } catch (e) {
    next(e);
  }
});
app.patch('/api/readings/:id', auth, role('PATIENT'), async (req: AuthedRequest, res, next) => {
  try {
    const input = readingSchema.parse(req.body);
    if (input.readingDate > today())
      throw fail(400, 'FUTURE_DATE', 'Date cannot be in the future.');
    const { rows: old } = await pool.query(
      'SELECT reading_date,slot FROM readings WHERE id=$1 AND patient_id=$2',
      [req.params.id, req.user!.id],
    );
    if (!old[0]) throw fail(404, 'READING_NOT_FOUND', 'Reading not found.');
    const { rows } = await pool.query(
      'UPDATE readings SET reading_date=$1::date,slot=$2,value=$3,updated_at=now() WHERE id=$4 AND patient_id=$5 RETURNING id,reading_date::text AS "readingDate",slot,value',
      [input.readingDate, input.slot, input.value, req.params.id, req.user!.id],
    );
    await invalidateReports(req.user!.id);
    return success(res, rows[0]);
  } catch (e: any) {
    if (e.code === '23505')
      return next(
        fail(
          409,
          'DUPLICATE_READING',
          `You already have a ${req.body.slot} reading for this date.`,
        ),
      );
    next(e);
  }
});
app.delete('/api/readings/:id', auth, role('PATIENT'), async (req: AuthedRequest, res, next) => {
  try {
    const r = await pool.query('DELETE FROM readings WHERE id=$1 AND patient_id=$2 RETURNING id', [
      req.params.id,
      req.user!.id,
    ]);
    if (!r.rowCount) throw fail(404, 'READING_NOT_FOUND', 'Reading not found.');
    await invalidateReports(req.user!.id);
    return success(res, { deleted: true });
  } catch (e) {
    next(e);
  }
});
for (const type of ['daily', 'month-to-date', 'monthly'])
  app.get(`/api/reports/${type}`, auth, role('PATIENT'), async (req: AuthedRequest, res, next) => {
    try {
      return success(res, await makeReport(req.user!.id, type, String(req.query.date || '')));
    } catch (e) {
      next(e);
    }
  });
app.get('/api/reports/trends', auth, role('PATIENT'), async (req: AuthedRequest, res, next) => {
  try {
    const date = String(req.query.date || today());
    let start: string;
    try {
      [start] = getReportRange('monthly', date);
    } catch {
      throw fail(400, 'INVALID_DATE', 'Invalid date.');
    }
    const { rows } = await pool.query(
      'SELECT reading_date::text AS date,round(avg(value)::numeric,1)::float AS average,count(*)::int AS count FROM readings WHERE patient_id=$1 AND reading_date BETWEEN $2::date AND $3::date GROUP BY reading_date ORDER BY reading_date',
      [req.user!.id, start, date],
    );
    return success(res, rows);
  } catch (e) {
    next(e);
  }
});
app.get('/api/reminders', auth, role('PATIENT'), async (req: AuthedRequest, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id,reminder_date::text AS "reminderDate",message,status,created_at AS "createdAt" FROM reminders WHERE patient_id=$1 ORDER BY reminder_date DESC LIMIT 50',
      [req.user!.id],
    );
    return success(res, rows);
  } catch (e) {
    next(e);
  }
});
app.get('/api/doctor/patients', auth, role('DOCTOR'), async (req: AuthedRequest, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const { rows } = await pool.query(
      "SELECT u.id,u.name,u.email FROM doctor_patient_assignments a JOIN users u ON u.id=a.patient_id WHERE a.doctor_id=$1 AND ($2='' OR u.name ILIKE $3 OR u.email ILIKE $3) ORDER BY u.name",
      [req.user!.id, search, `%${search}%`],
    );
    return success(res, rows);
  } catch (e) {
    next(e);
  }
});
app.get(
  '/api/doctor/patients/:patientId',
  auth,
  role('DOCTOR'),
  async (req: AuthedRequest, res, next) => {
    try {
      const patientId = String(req.params.patientId);
      await ensureDoctorAssignment(req.user!.id, patientId);
      const { rows } = await pool.query(
        "SELECT id,name,email FROM users WHERE id=$1 AND role='PATIENT'",
        [patientId],
      );
      return success(res, rows[0]);
    } catch (e) {
      next(e);
    }
  },
);
app.get(
  '/api/doctor/patients/:patientId/readings',
  auth,
  role('DOCTOR'),
  async (req: AuthedRequest, res, next) => {
    try {
      const patientId = String(req.params.patientId);
      await ensureDoctorAssignment(req.user!.id, patientId);
      const page = parsePage(req.query.page, 1, 1_000_000),
        limit = parsePage(req.query.limit, 20, 100);
      const count = await pool.query(
        'SELECT count(*)::int AS total FROM readings WHERE patient_id=$1',
        [patientId],
      );
      const { rows } = await pool.query(
        'SELECT id,reading_date::text AS "readingDate",slot,value FROM readings WHERE patient_id=$1 ORDER BY reading_date DESC,slot,id LIMIT $2 OFFSET $3',
        [patientId, limit, (page - 1) * limit],
      );
      return success(res, {
        items: rows,
        total: count.rows[0].total,
        page,
        limit,
        totalPages: Math.ceil(count.rows[0].total / limit),
      });
    } catch (e) {
      next(e);
    }
  },
);
app.get(
  '/api/doctor/patients/:patientId/reports',
  auth,
  role('DOCTOR'),
  async (req: AuthedRequest, res, next) => {
    try {
      const patientId = String(req.params.patientId);
      await ensureDoctorAssignment(req.user!.id, patientId);
      const type = String(req.query.type || '');
      return success(res, await makeReport(patientId, type, String(req.query.date || '')));
    } catch (e) {
      next(e);
    }
  },
);
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof z.ZodError)
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues[0]?.message || 'Invalid request.',
        details: err.issues.map((x) => ({ path: x.path.join('.'), message: x.message })),
      },
    });
  const status = err.status || 500;
  return res.status(status).json({
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: status === 500 ? 'Something went wrong.' : err.message,
    },
  });
});
export default app;
