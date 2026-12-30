import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { IDayOff } from '@/types/day-off';

import { DayOffDialog } from './DayOffDialog';

const run = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/queries', () => ({ QK: {} }));
vi.mock('@/services/days-off.service', () => ({ saveDayOff: vi.fn() }));
vi.mock('@/hooks/use-api-mutation', () => ({
  useApiMutation: () => ({ run, isPending: false, error: null }),
}));
vi.mock('@/components/ui/date-picker-field', () => ({
  DatePickerField: (p: {
    ariaLabel: string;
    value: string;
    onChange: (v: string) => void;
  }) => (
    <input
      aria-label={p.ariaLabel}
      value={p.value}
      onChange={e => p.onChange(e.target.value)}
    />
  ),
}));

// jsdom has none; the checkbox measures itself with it.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
);

const clients = [
  { _id: 'c1', name: 'Clinic' },
  { _id: 'c2', name: 'Dental' },
];
const vas = [{ _id: 'v1', name: 'Ana' }];
const open = (dayOff?: IDayOff) =>
  render(
    <DayOffDialog
      dayOff={dayOff}
      clients={clients}
      vas={vas}
      onClose={vi.fn()}
    />
  );
const setDay = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const setNote = (value: string) =>
  fireEvent.change(screen.getByLabelText('Note'), { target: { value } });
const save = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

describe('DayOffDialog', () => {
  beforeEach(() => run.mockReset().mockResolvedValue({ _id: 'd1' }));

  it('adds a one-day holiday for every client from a single date', async () => {
    open();
    save();
    expect(run).not.toHaveBeenCalled();
    expect(screen.getByText('Choose the first day')).toBeTruthy();
    setDay('First day', '2027-01-01');
    setNote('New Year');
    save();
    await waitFor(() =>
      expect(run).toHaveBeenCalledWith({
        id: undefined,
        type: 'holiday',
        from: '2027-01-01',
        to: '2027-01-01',
        note: 'New Year',
        clientIds: [],
      })
    );
  });

  it('needs a client when it is not for every one', async () => {
    open();
    setDay('First day', '2027-01-18');
    setNote('MLK Day');
    fireEvent.click(screen.getByLabelText('For every client'));
    save();
    expect(screen.getByText('Choose at least one client')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Dental'));
    save();
    await waitFor(() => expect(run).toHaveBeenCalledTimes(1));
    expect(run.mock.calls[0]![0]).toMatchObject({ clientIds: ['c2'] });
  });

  it('needs a note', () => {
    open();
    setDay('First day', '2027-01-01');
    setNote('  ');
    save();
    expect(run).not.toHaveBeenCalled();
    expect(screen.getByText('Note is required')).toBeTruthy();
  });

  it('refuses a last day before the first', () => {
    open();
    setDay('First day', '2027-01-10');
    setDay('Last day', '2027-01-08');
    save();
    expect(run).not.toHaveBeenCalled();
    expect(screen.getByText('Must be on or after the first day')).toBeTruthy();
  });

  it('opens saved leave with its VA and sends no clients', async () => {
    open({
      _id: 'd1',
      type: 'leave',
      from: '2027-02-01',
      to: '2027-02-05',
      clients: [],
      va: vas[0]!,
      note: 'Family',
    });
    expect(screen.queryByLabelText('For every client')).toBeNull();
    setDay('Last day', '2027-02-04');
    save();
    await waitFor(() =>
      expect(run).toHaveBeenCalledWith({
        id: 'd1',
        type: 'leave',
        from: '2027-02-01',
        to: '2027-02-04',
        note: 'Family',
        candidateId: 'v1',
      })
    );
  });
});
