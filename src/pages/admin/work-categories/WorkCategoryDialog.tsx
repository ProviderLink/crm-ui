import { useState } from 'react';

import { SearchInput } from '@/components/shared/FilterControls';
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
import { QK } from '@/hooks/queries';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { getApiError } from '@/lib/api-error';
import { saveWorkCategory } from '@/services/work-categories.service';
import type { IWorkCategory, RoleClients } from '@/types/work-category';

/** Adds a category, or edits the given one. Mount it per opening. */
export function WorkCategoryDialog({
  category,
  roles,
  roleClients,
  onClose,
}: {
  category?: IWorkCategory;
  roles: string[];
  roleClients: RoleClients;
  onClose: () => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [everyRole, setEveryRole] = useState(
    !category || category.roles.length === 0
  );
  const [chosen, setChosen] = useState(new Set(category?.roles));
  const [search, setSearch] = useState('');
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
    everyRole || chosen.size > 0 ? undefined : 'Choose at least one role';

  const query = search.trim().toLowerCase();
  const shown = roles.filter(r =>
    [r, ...(roleClients[r] ?? [])].some(t => t.toLowerCase().includes(query))
  );
  const allShownChosen = shown.length > 0 && shown.every(r => chosen.has(r));

  function toggle(names: string[], on: boolean) {
    setChosen(before => {
      const next = new Set(before);
      for (const n of names) {
        if (on) next.add(n);
        else next.delete(n);
      }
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
      roles: everyRole ? [] : [...chosen],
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

          <label
            htmlFor="category-every-role"
            className="flex items-center gap-2 text-sm"
          >
            <Checkbox
              id="category-every-role"
              checked={everyRole}
              onCheckedChange={v => setEveryRole(v === true)}
            />
            Show to every role
          </label>

          {!everyRole && (
            <Field
              label={`Roles (${chosen.size} chosen)`}
              error={tried ? rolesError : undefined}
            >
              <div className="flex items-center gap-2">
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Search roles or clients…"
                  label="Search roles or clients"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={shown.length === 0}
                  onClick={() => toggle(shown, !allShownChosen)}
                >
                  {allShownChosen ? 'Clear all' : 'Select all'}
                </Button>
              </div>
              <div className="max-h-60 overflow-y-auto rounded-md border border-border p-1">
                {shown.length === 0 ? (
                  <p className="px-2 py-3 text-sm text-muted-foreground">
                    No roles found.
                  </p>
                ) : (
                  shown.map(role => (
                    <label
                      key={role}
                      className="flex items-start gap-2 rounded px-2 py-1.5 text-sm hover:bg-white/[0.04]"
                    >
                      <Checkbox
                        className="mt-0.5"
                        checked={chosen.has(role)}
                        onCheckedChange={v => toggle([role], v === true)}
                      />
                      <span className="min-w-0 break-words">
                        {role}
                        {!!roleClients[role]?.length && (
                          <span className="block text-xs text-muted-foreground">
                            {roleClients[role].join(', ')}
                          </span>
                        )}
                      </span>
                    </label>
                  ))
                )}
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
