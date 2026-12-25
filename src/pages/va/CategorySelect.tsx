import { useEffect } from 'react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAssignmentCategoriesQuery } from '@/hooks/queries';

/** Picks from the categories set up for the role of the chosen assignment. */
export function CategorySelect({
  assignmentId,
  value,
  onChange,
  saved,
}: {
  assignmentId: string | undefined;
  value: string | undefined;
  onChange: (value: string) => void;
  /** The entry's own category: stays available even if since removed. */
  saved?: string;
}) {
  const { data, isLoading, isError } =
    useAssignmentCategoriesQuery(assignmentId);
  const names = data ?? [];
  const options = saved && !names.includes(saved) ? [saved, ...names] : names;

  // Another role was picked, and it does not have the category chosen before.
  const unavailable = !!data && !!value && !options.includes(value);
  useEffect(() => {
    if (unavailable) onChange('');
  }, [unavailable, onChange]);

  const placeholder = !assignmentId
    ? 'Select the role first'
    : isLoading
      ? 'Loading…'
      : isError
        ? 'Could not load. Refresh the page.'
        : 'Select category';

  return (
    <Select
      value={value ?? ''}
      // Radix reports '' while its options are still being put in place.
      onValueChange={v => v && onChange(v)}
      disabled={options.length === 0}
    >
      <SelectTrigger aria-label="Category">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map(name => (
          <SelectItem key={name} value={name}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
