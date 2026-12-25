import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { TaskField } from './TaskField';

const tasks: Record<string, string[]> = {
  a1: ['Process prior authorizations in [EMR]', 'Verify coverage'],
  empty: [],
};

vi.mock('@/hooks/queries', () => ({
  useAssignmentTasksQuery: (id?: string) => ({
    data: id ? tasks[id] : undefined,
    isLoading: false,
  }),
}));

// jsdom cannot open a Radix list, so a plain select stands in for it.
vi.mock('@/components/ui/select', () => ({
  Select: ({
    value,
    onValueChange,
    disabled,
    children,
  }: {
    value: string;
    onValueChange: (v: string) => void;
    disabled: boolean;
    children: React.ReactNode;
  }) => (
    <select
      aria-label="Task"
      value={value}
      disabled={disabled}
      onChange={e => onValueChange(e.target.value)}
    >
      <option value="" />
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectSeparator: () => null,
  SelectContent: ({ children }: { children: React.ReactNode }) => children,
  SelectItem: ({ value, children }: { value: string; children: string }) => (
    <option value={value}>{children}</option>
  ),
}));

function Form({ id, saved = '' }: { id?: string; saved?: string }) {
  const [value, setValue] = useState(saved);
  return (
    <TaskField
      assignmentId={id}
      value={value}
      onChange={setValue}
      error={value ? undefined : 'Task is required'}
    />
  );
}

const list = () => screen.queryByLabelText<HTMLSelectElement>('Task');
const box = () => screen.queryByRole<HTMLTextAreaElement>('textbox');
const pick = (label: string) => {
  const option = screen.getByText<HTMLOptionElement>(label);
  fireEvent.change(list()!, { target: { value: option.value } });
};

describe('TaskField', () => {
  it('fills an editable box with the picked task', () => {
    render(<Form id="a1" />);
    expect(box()).toBeNull();
    pick('Process prior authorizations in [EMR]');
    expect(box()!.value).toBe('Process prior authorizations in [EMR]');
    fireEvent.change(box()!, { target: { value: 'Process PAs in Epic' } });
    expect(box()!.value).toBe('Process PAs in Epic');
    // Still the same task after its wording changed.
    expect(list()!.value).toBe('Process prior authorizations in [EMR]');
  });

  it('gives an empty box for Other Task', () => {
    render(<Form id="a1" />);
    pick('Verify coverage');
    pick('Other Task');
    expect(screen.getByLabelText('Other Task')).toBe(box());
    expect(box()!.value).toBe('');
    expect(screen.getAllByText('Task is required')).toHaveLength(1);
  });

  it('is only a box when the job post lists no tasks', () => {
    render(<Form id="empty" />);
    expect(list()).toBeNull();
    expect(box()).not.toBeNull();
  });

  it('waits for the role', () => {
    render(<Form />);
    expect(list()!.disabled).toBe(true);
    expect(box()).toBeNull();
  });

  it('opens a saved entry on its task, or on Other with its text', () => {
    const { unmount } = render(<Form id="a1" saved="Verify coverage" />);
    expect(list()!.value).toBe('Verify coverage');
    unmount();
    render(<Form id="a1" saved="Trained a new hire" />);
    expect(screen.getByLabelText('Other Task')).toBe(box());
    expect(box()!.value).toBe('Trained a new hire');
  });
});
