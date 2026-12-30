import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { WorkCategoryDialog } from './WorkCategoryDialog';

vi.mock('@/hooks/queries', () => ({ QK: {} }));
vi.mock('@/services/work-categories.service', () => ({
  saveWorkCategory: vi.fn(),
}));
vi.mock('@/hooks/use-api-mutation', () => ({
  useApiMutation: () => ({ run: vi.fn(), isPending: false, error: null }),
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

describe('WorkCategoryDialog', () => {
  it('shows the clients of each role and finds a role by its client', () => {
    render(
      <WorkCategoryDialog
        roles={['Biller', 'Scribe']}
        roleClients={{ Biller: ['Dental', 'Podiatry'], Scribe: [] }}
        onClose={vi.fn()}
      />
    );
    fireEvent.click(screen.getByLabelText('Show to every role'));
    expect(screen.getByText('Dental, Podiatry')).toBeTruthy();
    expect(screen.getByText('Scribe')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Search roles or clients'), {
      target: { value: 'podi' },
    });
    expect(screen.getByText('Dental, Podiatry')).toBeTruthy();
    expect(screen.queryByText('Scribe')).toBeNull();
  });
});
