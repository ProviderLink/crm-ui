import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { IEodSubmission } from '@/types/eod-submission';

import { useEodSubmitForm } from './use-eod-submit-form';

const logged = {
  A: [
    {
      entryDate: '2026-11-04',
      taskCategory: 'Scheduling',
      taskDescription: 'Booked visits',
      timeSpent: 60,
      status: 'completed',
    },
  ],
  B: [] as unknown[],
};

let assignments: { _id: string }[];
let submitted: { _id: string; assignmentId: string; date: string }[] = [];
const create = vi.hoisted(() => vi.fn());
const update = vi.hoisted(() => vi.fn());

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('@/hooks/useMyAssignments', () => ({
  useMyAssignments: () => ({ assignments, isLoading: false, isError: false }),
}));
vi.mock('@/hooks/use-api-mutation', () => ({
  useApiMutation: ({
    mutationFn,
  }: {
    mutationFn: (v: unknown) => unknown;
  }) => ({
    run: mutationFn,
    error: null,
  }),
}));
vi.mock('@/services/eod-submissions.service', () => ({
  createEodSubmission: create,
  updateEodSubmission: update,
}));
vi.mock('@/hooks/queries', () => ({
  QK: { eodSubmissionsAll: [], eodContext: [], eodSubmission: () => [] },
  useCompanyDay: () => ({
    today: '2026-11-04',
    timezone: 'America/Chicago',
    isLoading: false,
  }),
  useEodSubmissionsQuery: () => ({ data: submitted, isLoading: false }),
  useWorkEntriesQuery: (filters: { assignmentId?: string }) => ({
    data: filters.assignmentId
      ? logged[filters.assignmentId as 'A' | 'B']
      : undefined,
  }),
}));

const rows = (r: { current: ReturnType<typeof useEodSubmitForm> }) =>
  r.current.workFields.map(f => [f.task, f.description]);

describe('useEodSubmitForm prefill', () => {
  beforeEach(() => {
    assignments = [{ _id: 'A' }, { _id: 'B' }];
  });

  it('fills rows from the log, and clears them on an assignment with none', async () => {
    const { result } = renderHook(() => useEodSubmitForm());
    expect(result.current.prefilledCount).toBe(0);

    act(() => result.current.setValue('assignmentId', 'A'));
    await waitFor(() =>
      expect(rows(result)).toEqual([['Scheduling', 'Booked visits']])
    );
    expect(result.current.prefilledCount).toBe(1);

    act(() => result.current.setValue('assignmentId', 'B'));
    await waitFor(() => expect(rows(result)).toEqual([['', '']]));
    expect(result.current.prefilledCount).toBe(0);
  });

  it('does not overwrite what the VA already typed', async () => {
    const { result } = renderHook(() => useEodSubmitForm());
    act(() => result.current.setValue('workEntries.0.task', 'My own task'));
    act(() => result.current.setValue('assignmentId', 'A'));
    await waitFor(() => expect(result.current.prefilledCount).toBe(0));
    expect(result.current.control._getWatch('workEntries.0.task')).toBe(
      'My own task'
    );
  });
});

describe('useEodSubmitForm for a submitted report', () => {
  const eod = {
    _id: 'eod1',
    assignmentId: 'A',
    date: '2026-11-04',
    shiftStart: '09:00',
    shiftEnd: '17:00',
    hoursWorked: 8,
    workEntries: [
      {
        task: 'Billing',
        description: 'Sent invoices',
        quantity: 4,
        status: 'completed',
        timeSpent: 90,
      },
    ],
    pendingTasks: 'None',
    blockers: 'None',
    communicatedWithClient: 'yes',
    clientNote: null,
  } as unknown as IEodSubmission;

  it('points a new form at the report already in for that role only', () => {
    submitted = [eod];
    assignments = [{ _id: 'A' }, { _id: 'B' }];
    const { result } = renderHook(() => useEodSubmitForm());
    act(() => result.current.setValue('assignmentId', 'A'));
    expect(result.current.submittedEod?._id).toBe('eod1');
    act(() => result.current.setValue('assignmentId', 'B'));
    expect(result.current.submittedEod).toBeUndefined();
    submitted = [];
  });

  it('keeps its own rows, not the work log, and saves over the same report', async () => {
    submitted = [eod];
    // The VA's only active role is another one; the report must not move to it.
    assignments = [{ _id: 'B' }];
    const { result } = renderHook(() => useEodSubmitForm(eod));
    expect(rows(result)).toEqual([['Billing', 'Sent invoices']]);
    expect(result.current.submittedEod).toBeUndefined();
    expect(result.current.hoursWorked).toBe(8);

    act(() => result.current.setValue('shiftEnd', '13:00'));
    await act(() => result.current.onFormSubmit());
    expect(create).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledTimes(1);
    const sent = update.mock.calls[0]![0] as Record<string, unknown>;
    expect(sent).toMatchObject({
      id: 'eod1',
      shiftEnd: '13:00',
      workEntries: eod.workEntries,
      clientNote: '',
    });
    expect(sent).not.toHaveProperty('assignmentId');
    submitted = [];
  });
});
