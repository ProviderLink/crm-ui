import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CategorySelect } from './CategorySelect';

const byAssignment: Record<string, string[]> = {
  designer: ['Data Entry', 'Research'],
  verifier: ['Data Entry', 'Verification'],
};

vi.mock('@/hooks/queries', () => ({
  useAssignmentCategoriesQuery: (id?: string) => ({
    data: id ? byAssignment[id] : undefined,
    isLoading: false,
    isError: false,
  }),
}));

const onChange = vi.fn();
const show = (
  assignmentId: string | undefined,
  value: string,
  saved?: string
) => (
  <CategorySelect
    assignmentId={assignmentId}
    value={value}
    onChange={onChange}
    saved={saved}
  />
);

describe('CategorySelect', () => {
  beforeEach(() => onChange.mockClear());

  it('asks for the role first', () => {
    render(show(undefined, ''));
    expect(screen.getByText('Select the role first')).toBeTruthy();
  });

  it('clears a category the newly picked role does not have', () => {
    const { rerender } = render(show('designer', 'Research'));
    expect(onChange).not.toHaveBeenCalled();
    rerender(show('verifier', 'Research'));
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('keeps a category both roles have', () => {
    const { rerender } = render(show('designer', 'Data Entry'));
    rerender(show('verifier', 'Data Entry'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps an entry's own category after it was removed", () => {
    render(show('designer', 'Scheduling', 'Scheduling'));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('combobox').textContent).toContain('Scheduling');
  });
});
