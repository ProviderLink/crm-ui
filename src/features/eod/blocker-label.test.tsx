import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { RecentEodItem } from '@/pages/client/client-dashboard/RecentEodItem';
import type { IEodSubmission } from '@/types/eod-submission';

import { EodDetailSheet } from './EodDetailSheet';
import { TaskSummary } from './TaskSummary';

const report = (blockers: string) =>
  ({
    _id: 'e1',
    assignmentId: 'a1',
    candidateId: 'v1',
    clientId: 'c1',
    date: '2027-01-04',
    shiftStart: '08:00',
    shiftEnd: '16:00',
    hoursWorked: 8,
    workEntries: [
      {
        task: 'Charts',
        description: 'Filed',
        quantity: 3,
        status: 'completed',
        timeSpent: 60,
      },
    ],
    pendingTasks: 'Two charts',
    blockers,
    createdAt: '2027-01-04T22:00:00.000Z',
  }) as unknown as IEodSubmission;

let opened: IEodSubmission;
vi.mock('@/hooks/queries', () => ({
  useEodSubmissionQuery: () => ({ data: opened, isLoading: false }),
}));

const LABEL = 'Blocker reported';

describe('the blocker label', () => {
  it.each(['None', ' none. ', 'N/A'])('is hidden for "%s"', text => {
    render(<TaskSummary eod={report(text)} />);
    render(
      <RecentEodItem eod={report(text)} displayName="Ana" onOpen={() => {}} />
    );
    expect(screen.queryByText(LABEL)).toBeNull();
  });

  it('shows for a real blocker', () => {
    render(<TaskSummary eod={report('No access to Epic')} />);
    render(
      <RecentEodItem
        eod={report('No access to Epic')}
        displayName="Ana"
        onOpen={() => {}}
      />
    );
    expect(screen.getAllByText(LABEL)).toHaveLength(2);
  });

  it('report details say there are none, or show the real one', () => {
    opened = report('None');
    const { unmount } = render(
      <EodDetailSheet eodId="e1" onOpenChange={() => {}} />
    );
    expect(screen.getByText('No blockers.')).toBeTruthy();
    unmount();
    opened = report('No access to Epic');
    render(<EodDetailSheet eodId="e1" onOpenChange={() => {}} />);
    expect(screen.getByText('No access to Epic')).toBeTruthy();
  });
});
