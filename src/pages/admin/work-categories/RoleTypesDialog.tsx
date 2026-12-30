import { PenLineIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { QK } from '@/hooks/queries';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { getApiError } from '@/lib/api-error';
import {
  deleteRoleType,
  saveRoleType,
} from '@/services/work-categories.service';
import type { IRoleType } from '@/types/work-category';

const MAX_NAME = 100;

/** Adds, renames and removes the types of VA. Mount it per opening. */
export function RoleTypesDialog({
  roleTypes,
  onClose,
}: {
  roleTypes: IRoleType[];
  onClose: () => void;
}) {
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<IRoleType | null>(null);

  const save = useApiMutation({
    mutationFn: saveRoleType,
    invalidate: [QK.workCategoriesAll],
    successMessage: 'Role type saved.',
    errorMessage: err => getApiError(err, 'Failed to save. Please try again.'),
    toastError: true,
  });
  const remove = useApiMutation({
    mutationFn: deleteRoleType,
    invalidate: [QK.workCategoriesAll, QK.assignmentsAll],
    successMessage: 'Role type removed.',
    errorMessage: err =>
      getApiError(err, 'Failed to remove. Please try again.'),
    toastError: true,
  });
  const busy = save.isPending || remove.isPending;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    if (await save.run({ name: newName.trim() })) setNewName('');
  }

  async function rename(e: React.FormEvent) {
    e.preventDefault();
    if (!editing?.name.trim()) return;
    if (await save.run({ id: editing._id, name: editing.name.trim() }))
      setEditing(null);
  }

  return (
    <Dialog open onOpenChange={o => !o && !busy && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Role types</DialogTitle>
          <DialogDescription>
            The types of VA. Each assignment has one, set in Assignments.
          </DialogDescription>
        </DialogHeader>

        <ul className="max-h-80 min-w-0 divide-y divide-border overflow-y-auto rounded-md border border-border">
          {roleTypes.map(role => (
            <li key={role._id} className="px-3 py-2">
              {editing?._id === role._id ? (
                <form onSubmit={rename} className="flex items-center gap-2">
                  <Input
                    value={editing.name}
                    onChange={e =>
                      setEditing({ ...editing, name: e.target.value })
                    }
                    maxLength={MAX_NAME}
                    aria-label="Role type name"
                    className="h-8"
                  />
                  <Button type="submit" size="sm" disabled={busy}>
                    Save
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </Button>
                </form>
              ) : (
                <div className="flex items-center gap-1">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm break-words">{role.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {role.assignments === 1
                        ? '1 open assignment'
                        : `${role.assignments} open assignments`}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Rename ${role.name}`}
                    title="Rename"
                    className="size-8 text-muted-foreground"
                    onClick={() => setEditing(role)}
                  >
                    <PenLineIcon className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${role.name}`}
                    title={
                      role.assignments > 0
                        ? 'Give its assignments another role type first'
                        : 'Remove'
                    }
                    disabled={busy || role.assignments > 0}
                    className="size-8 text-muted-foreground hover:text-destructive"
                    onClick={() => void remove.run(role._id)}
                  >
                    <Trash2Icon className="size-4" />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>

        <form onSubmit={add} className="flex items-center gap-2">
          <Input
            value={newName}
            onChange={e => setNewName(e.target.value)}
            maxLength={MAX_NAME}
            aria-label="New role type"
            placeholder="New role type"
          />
          <Button type="submit" size="sm" disabled={busy || !newName.trim()}>
            Add
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
