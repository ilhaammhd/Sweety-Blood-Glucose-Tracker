export const validCalendarDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
};
export function getReportRange(type: string, date: string): [string, string] {
  if (!validCalendarDate(date))
    throw Object.assign(new Error('Date must use YYYY-MM-DD and be valid.'), {
      status: 400,
      code: 'INVALID_DATE',
    });
  const [y, m] = date.split('-').map(Number);
  if (type === 'daily') return [date, date];
  if (type === 'month-to-date') return [`${y}-${String(m).padStart(2, '0')}-01`, date];
  if (type === 'monthly') {
    const last = new Date(Date.UTC(y, m - 1, 0)).toISOString().slice(0, 10);
    return [`${last.slice(0, 7)}-01`, last];
  }
  throw Object.assign(new Error('Report type must be daily, month-to-date, or monthly.'), {
    status: 400,
    code: 'INVALID_REPORT_TYPE',
  });
}
