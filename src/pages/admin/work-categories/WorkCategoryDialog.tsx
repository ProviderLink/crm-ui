import { useState } from 'react';

import { Field } from '@/components/shared/form-layout';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { QK } from '@/hooks/queries';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { getApiError } from '@/lib/api-error';
import { saveWorkCategory } from '@/services/work-categories.service';
import type {
  CategoryScope,
  IRoleType,
  IWorkCategory,
} from '@/types/work-category';

const SCOPE_LABELS: Record<CategoryScope, string> = {
  all: 'Every role',
  roles: 'Chosen role types',
  assignments: 'Chosen assignments only',
};

/** Adds a category, or edits the given one. Mount it per opening. */
export function WorkCategoryDialog({
  category,
  roleTypes,
  onClose,
}: {
  category?: IWorkCategory;
  roleTypes: IRoleType[];
  onClose: () => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [scope, setScope] = useState<CategoryScope>(category?.scope ?? 'all');
  const [chosen, setChosen] = useState(new Set(category?.roleTypeIds));
  const [tried, setTried] = useState(false);

  const save = useApiMutation({
    mutationFn: saveWorkCategory,
    // A new name also changes the work entries logged under the old one.
    invalidate: [QK.workCategoriesAll, QK.workEntriesAll],
    successMessage: category ? 'Category saved.' : 'Category added.',
    errorMessage: err => getApiError(err, 'Failed to save. Please try again.'),
  });

  const nameError = name.trim() ? undefined : 'Name is required';
  const rolesError =
    scope !== 'roles' || chosen.size > 0
      ? undefined
      : 'Choose at least one role type';

  function toggle(id: string, on: boolean) {
    setChosen(before => {
      const next = new Set(before);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (nameError || rolesError) return;
    const saved = await save.run({
      id: category?._id,
      name: name.trim(),
      scope,
      roleTypeIds: scope === 'roles' ? [...chosen] : [],
    });
    if (saved) onClose();
  }

  return (
    <Dialog open onOpenChange={o => !o && !save.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {category ? 'Edit category' : 'Add category'}
          </DialogTitle>
          <DialogDescription>
            {category
              ? 'A new name also changes on work already logged.'
              : 'VAs can pick it when they log work.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} noValidate className="min-w-0 space-y-4">
          {save.error && (
            <p className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {save.error}
            </p>
          )}

          <Field label="Name" error={tried ? nameError : undefined}>
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              maxLength={100}
              aria-label="Name"
              placeholder="e.g. Insurance Verification"
            />
          </Field>

          <Field
            label="Show to"
            hint={
              scope === 'assignments'
                ? 'Then add it to a VA in Assignments, under Work categories'
                : undefined
            }
          >
            <Select
              value={scope}
              onValueChange={v => setScope(v as CategoryScope)}
            >
              <SelectTrigger aria-label="Show to">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SCOPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          {scope === 'roles' && (
            <Field
              label={`Role types (${chosen.size} chosen)`}
              error={tried ? rolesError : undefined}
            >
              <div className="max-h-60 overflow-y-auto rounded-md border border-border p-1">
                {roleTypes.map(role => (
                  <label
                    key={role._id}
                    className="flex items-start gap-2 rounded px-2 py-1.5 text-sm hover:bg-white/[0.04]"
                  >
                    <Checkbox
                      className="mt-0.5"
                      checked={chosen.has(role._id)}
                      onCheckedChange={v => toggle(role._id, v === true)}
                    />
                    <span className="min-w-0 break-words">{role.name}</span>
                  </label>
                ))}
              </div>
            </Field>
          )}

          <DialogFooter className="gap-2 sm:space-x-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={save.isPending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={save.isPending}>
              {save.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
