import { TagsIcon } from 'lucide-react';
import { useState } from 'react';

import { SearchInput } from '@/components/shared/FilterControls';
import { Field, Section } from '@/components/shared/form-layout';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useWorkCategoriesQuery } from '@/hooks/queries';
import {
  isShown,
  isStandard,
  withCategory,
  type CategoryChanges,
} from '@/lib/work-categories';
import type { IWorkCategory } from '@/types/work-category';

/**
 * The type of VA, and the work categories they get from it. Ticking another
 * category adds it, and unticking one hides it, for this assignment only.
 */
export function AssignmentCategoriesSection({
  roleTypeId,
  onRoleTypeChange,
  changes,
  onChange,
  error,
}: {
  roleTypeId: string | null | undefined;
  onRoleTypeChange: (id: string) => void;
  changes: CategoryChanges;
  onChange: (update: (before: CategoryChanges) => CategoryChanges) => void;
  error?: string;
}) {
  const { data, isLoading, isError } = useWorkCategoriesQuery();
  const [search, setSearch] = useState('');
  // As it was when opened, so the list does not jump around while ticking.
  const [addedBefore] = useState(changes.extraCategoryIds);
  const categories = data?.categories ?? [];

  const query = search.trim().toLowerCase();
  // The role type's own first, then the added ones, then what can be added.
  const rank = (c: IWorkCategory) =>
    isStandard(c, roleTypeId) ? 0 : addedBefore.includes(c._id) ? 1 : 2;
  const listed = categories
    .filter(c => c.name.toLowerCase().includes(query))
    .sort((a, b) => rank(a) - rank(b));
  const shownCount = categories.filter(c =>
    isShown(c, roleTypeId, changes)
  ).length;

  return (
    <Section icon={<TagsIcon size={14} />} title="Work categories">
      <Field
        label="Role type"
        error={error ?? (isError ? 'Could not load. Refresh the page.' : '')}
        hint="Decides which categories the VA sees in Log Work"
      >
        <Select
          value={roleTypeId ?? ''}
          // Radix reports '' while its options are still being put in place.
          onValueChange={v => v && onRoleTypeChange(v)}
          disabled={!data}
        >
          <SelectTrigger
            aria-label="Role type"
            className="h-10 rounded-xl border-input"
          >
            <SelectValue
              placeholder={isLoading ? 'Loading…' : 'Select role type'}
            />
          </SelectTrigger>
          <SelectContent>
            {data?.roleTypes.map(r => (
              <SelectItem key={r._id} value={r._id}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {roleTypeId && data && (
        <Field
          label={`Categories in Log Work (${shownCount})`}
          hint="Tick to add or untick to hide, for this assignment only"
        >
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search categories…"
            className="w-full"
          />
          <div className="max-h-64 overflow-y-auto rounded-md border border-border p-1">
            {listed.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">
                No categories found.
              </p>
            ) : (
              listed.map(category => {
                const shown = isShown(category, roleTypeId, changes);
                const standard = isStandard(category, roleTypeId);
                return (
                  <label
                    key={category._id}
                    className="flex items-start gap-2 rounded px-2 py-1.5 text-sm hover:bg-white/[0.04]"
                  >
                    <Checkbox
                      className="mt-0.5"
                      checked={shown}
                      onCheckedChange={v =>
                        onChange(before =>
                          withCategory(category, v === true, roleTypeId, before)
                        )
                      }
                    />
                    <span className="min-w-0 flex-1 break-words">
                      {category.name}
                    </span>
                    {shown !== standard && (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {shown ? 'Added' : 'Hidden'}
                      </span>
                    )}
                  </label>
                );
              })
            )}
          </div>
        </Field>
      )}
    </Section>
  );
}
