import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import EodEditPage from './EodEditPage';

const query: {
  data?: { _id: string; date: string };
  error?: unknown;
  isFetchedAfterMount: boolean;
} = { isFetchedAfterMount: true };

vi.mock('react-router-dom', () => ({
  useParams: () => ({ id: 'eod1' }),
}));
vi.mock('@/hooks/queries', () => ({
  useCompanyDay: () => ({ today: '2027-01-04', isLoading: false }),
  useEodSubmissionQuery: () => query,
  useMyAllAssignmentsQuery: () => ({ data: [], isLoading: false }),
}));
vi.mock('./EodSubmitPage', () => ({
  EodForm: ({ editing }: { editing: { _id: string } }) => (
    <p>form for {editing._id}</p>
  ),
}));

const locked = /can no longer be changed/;

describe('EodEditPage', () => {
  beforeEach(() => {
    query.data = { _id: 'eod1', date: '2027-01-04' };
    query.isFetchedAfterMount = true;
  });

  it("opens today's report", () => {
    render(<EodEditPage />);
    expect(screen.getByText('form for eod1')).toBeTruthy();
  });

  it('does not open an earlier one', () => {
    query.data = { _id: 'eod1', date: '2027-01-03' };
    render(<EodEditPage />);
    expect(screen.getByText(locked)).toBeTruthy();
    expect(screen.queryByText('form for eod1')).toBeNull();
  });

  it('waits for the latest version instead of using a cached one', () => {
    query.isFetchedAfterMount = false;
    render(<EodEditPage />);
    expect(screen.queryByText('form for eod1')).toBeNull();
    expect(screen.queryByText(locked)).toBeNull();
  });
});
