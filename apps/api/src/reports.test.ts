import { describe, it, expect } from 'vitest';
import { getReportRange, validCalendarDate } from './reports';
describe('calendar report ranges', () => {
  it('uses inclusive daily and month-to-date ranges', () => {
    expect(getReportRange('daily', '2026-10-15')).toEqual(['2026-10-15', '2026-10-15']);
    expect(getReportRange('month-to-date', '2026-10-15')).toEqual(['2026-10-01', '2026-10-15']);
  });
  it('returns the complete previous month across year boundaries', () => {
    expect(getReportRange('monthly', '2027-01-15')).toEqual(['2026-12-01', '2026-12-31']);
  });
  it('handles leap year February', () => {
    expect(getReportRange('monthly', '2028-03-01')).toEqual(['2028-02-01', '2028-02-29']);
  });
  it('rejects normalized or invalid dates', () => {
    expect(validCalendarDate('2026-02-29')).toBe(false);
    expect(validCalendarDate('2028-02-29')).toBe(true);
    expect(() => getReportRange('daily', '15-10-2026')).toThrow();
  });
});
