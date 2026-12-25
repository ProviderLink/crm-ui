import { describe, expect, it } from 'vitest';

import {
  dayOffKey,
  eodComplianceRate,
  isReportDue,
  isWorkingDay,
} from './compliance';

// 2027-08-02 is a Monday; 2027-08-07 and 2027-08-08 are the weekend.
const active = (startDate: string, _id = 'a1') => ({
  _id,
  status: 'active' as const,
  startDate,
});

const none = new Set<string>();

describe('isWorkingDay', () => {
  it('is Monday to Friday', () => {
    expect(isWorkingDay('2027-08-02')).toBe(true);
    expect(isWorkingDay('2027-08-06')).toBe(true);
    expect(isWorkingDay('2027-08-07')).toBe(false);
    expect(isWorkingDay('2027-08-08')).toBe(false);
  });
});

describe('isReportDue', () => {
  it('is due on a working day once the assignment has started', () => {
    expect(isReportDue(active('2027-07-01'), '2027-08-03', none)).toBe(true);
    expect(isReportDue(active('2027-08-03'), '2027-08-03', none)).toBe(true);
  });

  it('is not due before the start date or at the weekend', () => {
    expect(isReportDue(active('2027-08-04'), '2027-08-03', none)).toBe(false);
    expect(isReportDue(active('2027-07-01'), '2027-08-07', none)).toBe(false);
  });

  it('is not due before EOD reporting began in the CRM', () => {
    // Thursday 31 Dec 2026, the day before, and Friday 1 Jan 2027.
    expect(isReportDue(active('2026-10-01'), '2026-12-31', none)).toBe(false);
    expect(isReportDue(active('2026-10-01'), '2027-01-01', none)).toBe(true);
  });

  it('is not due for an assignment on hold or ended', () => {
    const held = {
      _id: 'a1',
      status: 'on_hold' as const,
      startDate: '2027-07-01',
    };
    const ended = {
      _id: 'a1',
      status: 'ended' as const,
      startDate: '2027-07-01',
    };
    expect(isReportDue(held, '2027-08-03', none)).toBe(false);
    expect(isReportDue(ended, '2027-08-03', none)).toBe(false);
  });
});

describe('days off', () => {
  // Tuesday 3 Aug is off for a1 only.
  const daysOff = new Set([dayOffKey('a1', '2027-08-03')]);

  it('owe no report, for that assignment and day only', () => {
    const a1 = active('2027-07-01');
    const a2 = active('2027-07-01', 'a2');
    expect(isReportDue(a1, '2027-08-03', daysOff)).toBe(false);
    expect(isReportDue(a1, '2027-08-04', daysOff)).toBe(true);
    expect(isReportDue(a2, '2027-08-03', daysOff)).toBe(true);
  });

  it('do not lower the compliance rate', () => {
    const eods = [{ assignmentId: 'a1', date: '2027-08-02' }];
    const a = active('2027-08-02');
    expect(eodComplianceRate([a], eods, '2027-08-03', none)).toBe(50);
    expect(eodComplianceRate([a], eods, '2027-08-03', daysOff)).toBe(100);
  });
});

describe('eodComplianceRate', () => {
  const eod = (day: string, assignmentId = 'a1') => ({
    assignmentId,
    date: day,
  });

  it('counts only working days since the assignment started', () => {
    // Today is Wednesday 4 Aug; the week has Mon, Tue, Wed so far, plus the
    // previous Thu and Fri in the 7-day window.
    const a = active('2027-07-01');
    const eods = [eod('2027-08-04'), eod('2027-08-03')];
    // Due: Thu 29, Fri 30, Mon 2, Tue 3, Wed 4 -> 2 of 5.
    expect(eodComplianceRate([a], eods, '2027-08-04', none)).toBe(40);
  });

  it('does not count days before the start date as missed', () => {
    const a = active('2027-08-03');
    // Due: Tue 3 and Wed 4 only.
    expect(
      eodComplianceRate([a], [eod('2027-08-03')], '2027-08-04', none)
    ).toBe(50);
  });

  it('is null when nothing was due', () => {
    expect(eodComplianceRate([], [], '2027-08-04', none)).toBeNull();
    // Weekend-only window of a new assignment.
    expect(
      eodComplianceRate([active('2027-08-07')], [], '2027-08-08', none, 2)
    ).toBeNull();
  });

  it('keeps assignments of one VA apart', () => {
    const a1 = active('2027-08-02', 'a1');
    const a2 = active('2027-08-02', 'a2');
    expect(
      eodComplianceRate(
        [a1, a2],
        [eod('2027-08-02', 'a1')],
        '2027-08-02',
        none,
        1
      )
    ).toBe(50);
  });
});
