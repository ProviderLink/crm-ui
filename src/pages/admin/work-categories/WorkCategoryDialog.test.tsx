import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { IWorkCategory } from '@/types/work-category';

import { WorkCategoryDialog } from './WorkCategoryDialog';

const run = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/queries', () => ({ QK: {} }));
vi.mock('@/services/work-categories.service', () => ({
  saveWorkCategory: vi.fn(),
}));
vi.mock('@/hooks/use-api-mutation', () => ({
  useApiMutation: () => ({ run, isPending: false, error: null }),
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

const open = (category?: IWorkCategory) =>
  render(
    <WorkCategoryDialog
      category={category}
      roleTypes={[
        { _id: 'r1', name: 'Biller', assignments: 4 },
        { _id: 'r2', name: 'Scribe', assignments: 0 },
      ]}
      onClose={vi.fn()}
    />
  );
const save = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

describe('WorkCategoryDialog', () => {
  beforeEach(() => run.mockReset().mockResolvedValue({ _id: 'c1' }));

  it('adds one for every role by default', async () => {
    open();
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Data Entry' },
    });
    save();
    await waitFor(() =>
      expect(run).toHaveBeenCalledWith({
        id: undefined,
        name: 'Data Entry',
        scope: 'all',
        roleTypeIds: [],
      })
    );
  });

  it('needs a role type when it is for chosen ones', async () => {
    open({ _id: 'c1', name: 'Coding', scope: 'roles', roleTypeIds: ['r1'] });
    fireEvent.click(screen.getByLabelText('Biller'));
    save();
    expect(run).not.toHaveBeenCalled();
    expect(screen.getByText('Choose at least one role type')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Scribe'));
    save();
    await waitFor(() => expect(run).toHaveBeenCalledTimes(1));
    expect(run.mock.calls[0]![0]).toMatchObject({ roleTypeIds: ['r2'] });
  });
});
