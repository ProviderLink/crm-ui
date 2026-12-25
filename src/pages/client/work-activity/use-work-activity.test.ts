import { renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { useWorkActivity } from './use-work-activity';

const entry = (entryDate: string) => ({
  _id: entryDate,
  assignmentId: 'a1',
  candidateId: 'v1',
  entryDate,
  taskCategory: 'Admin',
  taskDescription: 'Charts',
  timeSpent: 60,
});
// The server sends work dates as midnight UTC timestamps, not bare days.
const entries = [
  entry('2027-01-07T00:00:00.000Z'),
  entry('2026-12-08T00:00:00.000Z'),
  entry('2027-01-08T00:00:00.000Z'),
];

vi.mock('@/hooks/store', () => ({ useAppSelector: () => null }));
vi.mock('@/hooks/queries', () => ({
  useCompanyDay: () => ({ today: '2027-01-07' }),
  useAllAssignmentsQuery: () => ({ data: [] }),
  useEodSubmissionsQuery: () => ({ data: [] }),
  useHiredVasForClientQuery: () => ({ data: [] }),
  useWorkEntriesQuery: () => ({ data: entries }),
}));

it('shows work logged on the first and last day of the range, today included', () => {
  const { result } = renderHook(() => useWorkActivity());
  expect(result.current.filteredEntries.map(e => e._id)).toEqual([
    '2027-01-07T00:00:00.000Z',
    '2026-12-08T00:00:00.000Z',
  ]);
});
