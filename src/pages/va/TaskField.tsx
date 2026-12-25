import { useState } from 'react';

import { Field } from '@/components/shared/form-layout';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAssignmentTasksQuery } from '@/hooks/queries';

/** Not a task text: those are never blank inside. */
const OTHER = '__other__';

/**
 * What the VA did: a task from their job post, which they can then edit, or
 * "Other Task" with a box to type in. Without tasks in the post it is only the
 * box. Mount it per assignment (`key`), since each has its own job.
 */
export function TaskField({
  assignmentId,
  value,
  onChange,
  error,
}: {
  assignmentId: string | undefined;
  value: string | undefined;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { data, isLoading } = useAssignmentTasksQuery(assignmentId);
  const tasks = data ?? [];
  const [picked, setPicked] = useState<string | null>(null);

  // A saved entry opens on its own task, or on Other if it is worded freely.
  const choice =
    picked ?? (value ? (tasks.includes(value) ? value : OTHER) : '');
  const hasList = tasks.length > 0;
  const waiting = !assignmentId || isLoading;
  const showBox = !!choice || (!waiting && !hasList);
  const fromList = hasList && !!choice && choice !== OTHER;

  function pick(next: string) {
    // Radix reports '' while its options are still being put in place.
    if (!next) return;
    setPicked(next);
    if (next !== OTHER) onChange(next);
    // Moving to Other starts empty; text already typed there is kept.
    else if (choice !== OTHER) onChange('');
  }

  return (
    <>
      {(hasList || waiting) && (
        <Field
          label="Task from your job post"
          error={showBox ? undefined : error}
        >
          <Select value={choice} onValueChange={pick} disabled={!hasList}>
            <SelectTrigger aria-label="Task">
              <SelectValue
                placeholder={
                  !assignmentId
                    ? 'Select the role first'
                    : isLoading
                      ? 'Loading…'
                      : 'Select a task'
                }
              />
            </SelectTrigger>
            <SelectContent className="max-h-80 w-(--radix-select-trigger-width)">
              {/* First, so it is not lost under a long list. */}
              <SelectItem value={OTHER}>Other Task</SelectItem>
              <SelectSeparator />
              {tasks.map(task => (
                <SelectItem key={task} value={task}>
                  {task}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}

      {showBox && (
        <Field
          label={
            fromList ? 'Task details' : hasList ? 'Other Task' : 'Description'
          }
          error={error}
          hint={
            fromList
              ? 'You can edit this, for example to add the EMR name'
              : 'Be specific — what did you do?'
          }
        >
          <Textarea
            aria-label={fromList ? 'Task details' : 'Other Task'}
            placeholder="e.g. Updated patient records in Epic"
            className="resize-none"
            rows={3}
            value={value ?? ''}
            onChange={e => onChange(e.target.value)}
          />
        </Field>
      )}
    </>
  );
}
