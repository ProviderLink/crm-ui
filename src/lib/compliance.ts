import { addDaysToDateKey, weekdayOfDateKey } from '@/lib/time';
import type { IAssignment } from '@/types/assignment';
import type { IEodSubmission } from '@/types/eod-submission';

/**
 * The day VAs start submitting EOD reports in the CRM. No report is due before
 * it, even for assignments that started earlier. The backend keeps the same
 * day in `assignments/eodStart.ts`.
 */
export const EOD_START_DAY = '2027-01-01';

/** Monday to Friday; a daily report is not expected at the weekend. */
export function isWorkingDay(dayKey: string): boolean {
  const weekday = weekdayOfDateKey(dayKey);
  return weekday >= 1 && weekday <= 5;
}

/** One assignment's day, as held in the set of days off. */
export const dayOffKey = (assignmentId: string, dayKey: string): string =>
  `${assignmentId}::${dayKey}`;

/**
 * Whether the VA on this assignment owes a daily report on `dayKey`: the
 * assignment is active, has started, and the day is a working day on or after
 * the day EOD reporting began, and not a holiday, leave or excused day
 * (`daysOff`, from `useDaysOff`).
 */
export function isReportDue(
  assignment: Pick<IAssignment, '_id' | 'status' | 'startDate'>,
  dayKey: string,
  daysOff: ReadonlySet<string>
): boolean {
  return (
    assignment.status === 'active' &&
    dayKey >= EOD_START_DAY &&
    assignment.startDate.slice(0, 10) <= dayKey &&
    isWorkingDay(dayKey) &&
    !daysOff.has(dayOffKey(assignment._id, dayKey))
  );
}

/**
 * Share of the reports due over the last `days` days (ending `today`) that
 * were filed, as a whole percent; null when none were due.
 */
export function eodComplianceRate(
  assignments: Pick<IAssignment, '_id' | 'status' | 'startDate'>[],
  eods: Pick<IEodSubmission, 'assignmentId' | 'date'>[],
  today: string,
  daysOff: ReadonlySet<string>,
  days = 7
): number | null {
  const filed = new Set(eods.map(e => `${e.assignmentId}::${e.date}`));
  let due = 0;
  let done = 0;
  for (let i = 0; i < days; i++) {
    const day = addDaysToDateKey(today, -i);
    for (const a of assignments) {
      if (!isReportDue(a, day, daysOff)) continue;
      due++;
      if (filed.has(`${a._id}::${day}`)) done++;
    }
  }
  return due > 0 ? Math.round((done / due) * 100) : null;
}
