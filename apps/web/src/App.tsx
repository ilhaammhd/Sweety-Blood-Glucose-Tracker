import ReadingHistory from './pages/ReadingHistory';
import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  HeartPulse,
  LogOut,
  Plus,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { api } from './api';
type User = { id: string; name: string; email: string; role: 'PATIENT' | 'DOCTOR' };
type Reading = { id: string; readingDate: string; slot: string; value: number };
const SLOTS = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'];
function App() {
  const [user, setUser] = useState<User | null>(null),
    [ready, setReady] = useState(false);
  useEffect(() => {
    api<{ user: User }>('/auth/me')
      .then((x) => setUser(x.user))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  if (!ready)
    return (
      <div className="boot" aria-label="Loading application">
        <span />
      </div>
    );
  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" /> : <Auth mode="login" onUser={setUser} />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to="/" /> : <Auth mode="register" onUser={setUser} />}
      />
      <Route
        path="*"
        element={
          user ? <Shell user={user} onLogout={() => setUser(null)} /> : <Navigate to="/login" />
        }
      />
    </Routes>
  );
}
function Auth({ mode, onUser }: { mode: 'login' | 'register'; onUser: (u: User) => void }) {
  const nav = useNavigate(),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      const data = await api<{ user: User }>(`/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify({
          name: f.get('name'),
          email: f.get('email'),
          password: f.get('password'),
        }),
      });
      if (mode === 'login') {
        onUser(data.user);
        nav('/');
      } else {
        setError('Account created. Please sign in.');
        nav('/login');
      }
    } catch (x) {
      setError((x as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-mark">
          <HeartPulse size={21} />
        </div>
        <p className="eyebrow">SWEETY HEALTH</p>
        <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="muted">A calm place to keep track of your readings.</p>
        <form onSubmit={submit} className="stack">
          {mode === 'register' && (
            <label>
              Your name
              <input name="name" autoComplete="name" required minLength={1} />
            </label>
          )}
          <label>
            Email address
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={mode === 'register' ? 10 : 1}
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>
        <p className="switch-auth">
          {mode === 'login' ? (
            <>
              New to Sweety? <Link to="/register">Create an account</Link>
            </>
          ) : (
            <>
              Already registered? <Link to="/login">Sign in</Link>
            </>
          )}
        </p>
        <p className="fine">For personal tracking and visualization only.</p>
      </section>
    </main>
  );
}
function Shell({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    onLogout();
  }
  const patientNav = [
    ['Overview', '/', Activity],
    ['Reading history', '/readings', BookOpen],
    ['Reports & trends', '/reports', BarChart3],
    ['Reminders', '/reminders', CalendarDays],
  ] as const;
  return (
    <div className="layout">
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <Link to="/" className="logo">
          <span className="brand-mark">
            <HeartPulse size={20} />
          </span>
          <span>
            Sweety<small>GLUCOSE TRACKER</small>
          </span>
        </Link>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {user.role === 'PATIENT' ? (
            patientNav.map(([name, to, Icon]) => (
              <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>
                <Icon size={17} />
                {name}
              </NavLink>
            ))
          ) : (
            <NavLink to="/doctor">
              <Users size={17} />
              Assigned patients
            </NavLink>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-note">
            <ShieldCheck size={16} />
            <span>Your readings are private and secure.</span>
          </div>
          <div className="user-chip">
            <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
            <div className="user-meta">
              <strong>{user.name}</strong>
              <span>{user.role === 'DOCTOR' ? 'Care team' : 'Patient account'}</span>
            </div>
            <button className="icon-button" aria-label="Sign out" onClick={logout}>
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button
            className="mobile-menu"
            aria-label="Toggle navigation"
            onClick={() => setOpen(!open)}
          >
            <ChevronDown />
          </button>
          <span className="crumb">
            {user.role === 'DOCTOR' ? 'Care team portal' : 'Your health space'}
          </span>
          <span className="top-date">
            {new Intl.DateTimeFormat('en', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            }).format(new Date())}
          </span>
        </header>
        <div className="content">
          <Routes>
            <Route
              path="/"
              element={user.role === 'DOCTOR' ? <Doctor /> : <Dashboard user={user} />}
            />
            <Route
              path="/readings"
              element={user.role === 'DOCTOR' ? <Navigate to="/doctor" /> : <History />}
            />
            <Route
              path="/readings/new"
              element={user.role === 'DOCTOR' ? <Navigate to="/doctor" /> : <ReadingForm />}
            />
            <Route
              path="/readings/:id/edit"
              element={user.role === 'DOCTOR' ? <Navigate to="/doctor" /> : <ReadingForm />}
            />
            <Route path="/reports" element={user.role === 'DOCTOR' ? <Doctor /> : <Reports />} />
            <Route path="/reminders" element={<Reminders />} />
            <Route path="/doctor" element={<Doctor />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
function Dashboard({ user }: { user: User }) {
  const [report, setReport] = useState<any>(null);
  useEffect(() => {
    api<any>(
      `/reports/daily?date=${new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })}`,
    )
      .then(setReport)
      .catch(() => {});
  }, []);
  return (
    <>
      <div className="welcome-row">
        <div>
          <p className="eyebrow">YOUR OVERVIEW</p>
          <h1>Good day, {user.name.split(' ')[0]}</h1>
          <p className="muted">Small, steady steps make a helpful record over time.</p>
        </div>
        <Link className="primary link-button" to="/readings/new">
          <Plus size={17} /> Add reading
        </Link>
      </div>
      <div className="stats-grid">
        <Stat
          label="Today's readings"
          value={report?.count ?? '—'}
          hint="of 4 possible entries"
          icon={<ClipboardList />}
        />
        <Stat
          label="Today's average"
          value={report?.average == null ? '—' : `${report.average}`}
          hint="mg/dL · recorded values"
          icon={<Activity />}
        />
        <Stat
          label="Highest today"
          value={report?.maximum ?? '—'}
          hint="mg/dL · recorded values"
          icon={<BarChart3 />}
        />
      </div>
      <div className="section-heading">
        <div>
          <h2>Today's check-ins</h2>
          <p className="muted">Your entries, organized by time of day.</p>
        </div>
        <Link to="/readings">
          View history <ChevronRight size={15} />
        </Link>
      </div>
      <div className="slot-grid">
        {SLOTS.map((s) => {
          const r = (report?.readings || []).find((x: Reading) => x.slot === s);
          return (
            <div className={'slot-card ' + (r ? 'filled' : '')} key={s}>
              <span className="slot-dot" />
              <span className="slot-name">{s}</span>
              <strong>{r ? `${r.value} mg/dL` : 'Not recorded'}</strong>
              <small>{r ? 'Recorded today' : 'Add when ready'}</small>
            </div>
          );
        })}
      </div>
      <div className="note-card">
        <div className="note-icon">
          <HeartPulse size={19} />
        </div>
        <div>
          <strong>A record for your conversations</strong>
          <p>
            These entries are for tracking and discussion with your care team. Sweety does not
            provide medical advice.
          </p>
        </div>
      </div>
    </>
  );
}
function Stat({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: any;
  hint: string;
  icon: any;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <strong className="stat-value">{value}</strong>
      <small>{hint}</small>
    </div>
  );
}
export function ReadingForm() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate(),
    editing = Boolean(id),
    [form, setForm] = useState({
      readingDate: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
      slot: SLOTS[0],
      value: '',
    }),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    if (editing)
      api<Reading>(`/readings/${id}`, { signal: controller.signal })
        .then((r) =>
          setForm({
            readingDate: r.readingDate.slice(0, 10),
            slot: r.slot,
            value: String(r.value),
          }),
        )
        .catch((e) => {
          if (!controller.signal.aborted) setError(e.message);
        });
    return () => controller.abort();
  }, [editing, id]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const value = Number(form.value);
    if (!form.value) {
      setError('Please enter a glucose value.');
      return;
    }
    if (!Number.isInteger(value)) {
      setError('Value must be a whole number.');
      return;
    }
    if (value < 40 || value > 600) {
      setError('Value must be between 40 and 600 mg/dL.');
      return;
    }
    if (form.readingDate > new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })) {
      setError('Date cannot be in the future.');
      return;
    }
    setBusy(true);
    try {
      await api(editing ? `/readings/${id}` : '/readings', {
        method: editing ? 'PATCH' : 'POST',
        body: JSON.stringify({ ...form, value }),
      });
      nav('/readings');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Link className="back-link" to="/readings">
        <ChevronLeft size={16} /> Back to history
      </Link>
      <div className="page-heading">
        <p className="eyebrow">READING ENTRY</p>
        <h1>{editing ? 'Edit reading' : 'Add a reading'}</h1>
        <p className="muted">
          Enter a value from your meter to keep your personal record up to date.
        </p>
      </div>
      <form className="form-card stack" onSubmit={submit}>
        <label>
          Reading date
          <input
            type="date"
            value={form.readingDate}
            max={new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })}
            onChange={(e) => setForm({ ...form, readingDate: e.target.value })}
            required
          />
        </label>
        <label>
          Time of day
          <select value={form.slot} onChange={(e) => setForm({ ...form, slot: e.target.value })}>
            {SLOTS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Glucose value <span className="unit-label">mg/dL</span>
          <input
            type="number"
            inputMode="numeric"
            min="40"
            max="600"
            step="1"
            placeholder="e.g. 98"
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
            required
          />
        </label>
        <p className="field-help">Whole numbers from 40 to 600 mg/dL.</p>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="form-actions">
          <Link className="secondary" to="/readings">
            Cancel
          </Link>
          <button className="primary" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Save reading'}
          </button>
        </div>
      </form>
    </>
  );
}
function History() {
  return <ReadingHistory />;
}
function Reports() {
  const [type, setType] = useState('daily'),
    [date, setDate] = useState(
      new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
    ),
    [report, setReport] = useState<any>(null),
    [trend, setTrend] = useState<any[]>([]),
    [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setReport(null);
    setError('');
    const path = type === 'daily' ? 'daily' : type === 'mtd' ? 'month-to-date' : 'monthly';
    api<any>(`/reports/${path}?date=${date}`, { signal: controller.signal })
      .then(setReport)
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    api<any>(`/reports/trends?date=${date}`, { signal: controller.signal })
      .then(setTrend)
      .catch(() => {
        if (!controller.signal.aborted) setTrend([]);
      });
    return () => controller.abort();
  }, [type, date]);
  const title =
    type === 'daily' ? 'Daily report' : type === 'mtd' ? 'Month-to-date' : 'Previous month';
  return (
    <>
      <div className="page-heading">
        <p className="eyebrow">YOUR PATTERNS</p>
        <h1>Reports & trends</h1>
        <p className="muted">A clear summary of the readings you’ve recorded.</p>
      </div>
      <div className="report-controls">
        <div className="segmented" role="tablist" aria-label="Report type">
          {[
            ['daily', 'Daily'],
            ['mtd', 'Month to date'],
            ['monthly', 'Previous month'],
          ].map(([v, l]) => (
            <button
              role="tab"
              aria-selected={type === v}
              className={type === v ? 'active' : ''}
              onClick={() => setType(v)}
              key={v}
            >
              {l}
            </button>
          ))}
        </div>
        <label>
          Reference date
          <input
            aria-label="Reference date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            max={new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })}
          />
        </label>
      </div>
      <div className="report-range">
        <CalendarDays size={16} />
        {report ? `${report.startDate} — ${report.endDate}` : 'Loading report…'}{' '}
        <span>· {title}</span>
      </div>
      {error && <p className="error">{error}</p>}
      {report && (
        <>
          <div className="stats-grid report-stats">
            <Stat label="Maximum" value={report.maximum ?? '—'} hint="mg/dL" icon={<BarChart3 />} />
            <Stat label="Minimum" value={report.minimum ?? '—'} hint="mg/dL" icon={<Activity />} />
            <Stat
              label="Average"
              value={report.average ?? '—'}
              hint="mg/dL · one decimal place"
              icon={<HeartPulse />}
            />
            <Stat
              label="Readings"
              value={report.count}
              hint="in selected period"
              icon={<ClipboardList />}
            />
          </div>
          {report.count === 0 ? (
            <div className="empty-panel">
              <div className="empty-icon">
                <BarChart3 />
              </div>
              <h3>No readings in this period</h3>
              <p>Add entries to see your recorded values summarized here.</p>
            </div>
          ) : (
            <>
              <div className="chart-card">
                <div className="section-heading">
                  <div>
                    <h2>Monthly average trend</h2>
                    <p className="muted">Daily average from recorded readings · mg/dL</p>
                  </div>
                </div>
                <div className="chart-area">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trend} margin={{ top: 12, right: 12, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#edf1ef" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(x) => String(x).slice(8)}
                        tick={{ fontSize: 11, fill: '#78847e' }}
                      />
                      <YAxis tick={{ fontSize: 11, fill: '#78847e' }} />
                      <Tooltip
                        labelFormatter={(x) => String(x)}
                        formatter={(v: any) => [`${v} mg/dL`, 'Average']}
                      />
                      <Line
                        type="monotone"
                        dataKey="average"
                        stroke="#12856e"
                        strokeWidth={2.5}
                        dot={{ r: 3, fill: '#12856e' }}
                        connectNulls={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <p className="chart-caption">
                  Only dates with recorded readings are shown. This chart is a personal record, not
                  a medical interpretation.
                </p>
              </div>
              {type === 'daily' && (
                <div className="chart-card daily-chart">
                  <div className="section-heading">
                    <div>
                      <h2>Today’s recorded values</h2>
                      <p className="muted">Reading by time slot · mg/dL</p>
                    </div>
                  </div>
                  <div className="chart-area">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={report.readings}
                        margin={{ top: 12, right: 12, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#edf1ef" />
                        <XAxis
                          dataKey="slot"
                          tickFormatter={(x) => String(x).replace(' (fasting)', '')}
                          interval={0}
                          tick={{ fontSize: 9, fill: '#78847e' }}
                        />
                        <YAxis tick={{ fontSize: 11, fill: '#78847e' }} />
                        <Tooltip formatter={(v: any) => [`${v} mg/dL`, 'Recorded value']} />
                        <Bar dataKey="value" fill="#49a995" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
              <div className="daily-list">
                <h2>Readings on this day</h2>
                {type === 'daily' ? (
                  report.readings.map((r: Reading) => (
                    <div className="daily-row" key={r.id}>
                      <span className="slot-dot" />
                      <span>{r.slot}</span>
                      <strong>
                        {r.value} <small>mg/dL</small>
                      </strong>
                    </div>
                  ))
                ) : (
                  <p className="muted">Daily entries are available in the Daily report.</p>
                )}
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}
function Reminders() {
  const [items, setItems] = useState<any[]>([]),
    [err, setErr] = useState('');
  useEffect(() => {
    api<any[]>('/reminders')
      .then(setItems)
      .catch((e) => setErr(e.message));
  }, []);
  return (
    <>
      <div className="page-heading">
        <p className="eyebrow">GENTLE NUDGES</p>
        <h1>Reminders</h1>
        <p className="muted">A history of reminders to complete your daily record.</p>
      </div>
      {err && <p className="error">{err}</p>}
      {items.length === 0 ? (
        <div className="empty-panel">
          <div className="empty-icon">
            <CalendarDays />
          </div>
          <h3>All caught up</h3>
          <p>No reminders have been logged for your account.</p>
        </div>
      ) : (
        <div className="table-card">
          {items.map((x) => (
            <div className="reminder-row" key={x.id}>
              <div className="reminder-icon">
                <CalendarDays />
              </div>
              <div>
                <strong>{x.message}</strong>
                <p>
                  {x.reminderDate} · {x.status.toLowerCase()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
function Doctor() {
  const [patients, setPatients] = useState<any[]>([]),
    [search, setSearch] = useState(''),
    [selected, setSelected] = useState<any>(null),
    [report, setReport] = useState<any>(null),
    [readings, setReadings] = useState<any[]>([]),
    [error, setError] = useState(''),
    [date, setDate] = useState(
      new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
    ),
    [type, setType] = useState('daily');
  useEffect(() => {
    const t = setTimeout(
      () =>
        api<any[]>(`/doctor/patients?search=${encodeURIComponent(search)}`)
          .then(setPatients)
          .catch((e) => setError(e.message)),
      180,
    );
    return () => clearTimeout(t);
  }, [search]);
  async function loadReport(patient: any, kind = type, day = date) {
    setType(kind);
    setDate(day);
    try {
      setReport(await api<any>(`/doctor/patients/${patient.id}/reports?type=${kind}&date=${day}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function choose(p: any) {
    setSelected(p);
    try {
      const [r, h] = await Promise.all([
        api<any>(`/doctor/patients/${p.id}/reports?type=${type}&date=${date}`),
        api<any>(`/doctor/patients/${p.id}/readings?limit=10`),
      ]);
      setReport(r);
      setReadings(h.items);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <div className="page-heading">
        <p className="eyebrow">CARE TEAM</p>
        <h1>Assigned patients</h1>
        <p className="muted">View records for patients explicitly assigned to your care.</p>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="doctor-layout">
        <section className="patient-list">
          <label className="search-box">
            Search patients
            <input
              placeholder="Name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          {patients.length === 0 ? (
            <div className="empty-state">
              <Users />
              <p>No assigned patients found.</p>
            </div>
          ) : (
            patients.map((p) => (
              <button
                className={'patient-item ' + (selected?.id === p.id ? 'selected' : '')}
                key={p.id}
                onClick={() => choose(p)}
              >
                <div className="avatar">{p.name[0]}</div>
                <div>
                  <strong>{p.name}</strong>
                  <small>{p.email}</small>
                </div>
                <ChevronRight size={16} />
              </button>
            ))
          )}
        </section>
        <section className="patient-detail">
          {!selected ? (
            <div className="empty-panel">
              <div className="empty-icon">
                <Stethoscope />
              </div>
              <h3>Select an assigned patient</h3>
              <p>Their reading history and report will appear here.</p>
            </div>
          ) : (
            <>
              <div className="detail-title">
                <div>
                  <p className="eyebrow">PATIENT OVERVIEW</p>
                  <h2>{selected.name}</h2>
                  <span className="muted">{selected.email}</span>
                </div>
                <div className="doctor-controls">
                  <label>
                    Report type
                    <select value={type} onChange={(e) => loadReport(selected, e.target.value)}>
                      <option value="daily">Daily</option>
                      <option value="month-to-date">Month to date</option>
                      <option value="monthly">Previous month</option>
                    </select>
                  </label>
                  <label>
                    Reference date
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => loadReport(selected, type, e.target.value)}
                    />
                  </label>
                </div>
              </div>
              <div className="stats-grid">
                <Stat
                  label="Readings"
                  value={report?.count ?? '—'}
                  hint="in selected period"
                  icon={<ClipboardList />}
                />
                <Stat
                  label="Average"
                  value={report?.average ?? '—'}
                  hint="mg/dL"
                  icon={<Activity />}
                />
                <Stat
                  label="Range"
                  value={report?.minimum == null ? '—' : `${report.minimum}–${report.maximum}`}
                  hint="mg/dL · recorded"
                  icon={<BarChart3 />}
                />
              </div>
              <h3 className="subheading">Recent readings</h3>
              {readings.length === 0 ? (
                <p className="muted">No readings have been recorded.</p>
              ) : (
                readings.map((r) => (
                  <div className="daily-row" key={r.id}>
                    <span className="slot-dot" />
                    <span>
                      {r.readingDate.slice(0, 10)} · {r.slot}
                    </span>
                    <strong>
                      {r.value} <small>mg/dL</small>
                    </strong>
                  </div>
                ))
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}
export default App;
