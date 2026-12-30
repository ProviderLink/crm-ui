import type { ColumnDef } from '@tanstack/react-table';
import { PenLineIcon, Trash2Icon } from 'lucide-react';

import { RowActions } from '@/components/shared/RowActions';
import { Button } from '@/components/ui/button';
import type { IWorkCategory, RoleClients } from '@/types/work-category';

export function buildWorkCategoryColumns({
  roleClients,
  onEdit,
  onRemove,
}: {
  roleClients: RoleClients;
  onEdit: (category: IWorkCategory) => void;
  onRemove: (category: IWorkCategory) => void;
}): ColumnDef<IWorkCategory>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Category',
      size: 240,
      cell: ({ row }) => (
        <span className="text-sm font-medium">{row.original.name}</span>
      ),
    },
    {
      id: 'roles',
      header: () => <span className="normal-case">Shown to</span>,
      enableSorting: false,
      meta: { fill: true },
      cell: ({ row }) => {
        const roles = row.original.roles.map(role => {
          const clients = roleClients[role] ?? [];
          return clients.length > 0 ? `${role} (${clients.join(', ')})` : role;
        });
        return roles.length === 0 ? (
          <span className="text-sm text-muted-foreground">Every role</span>
        ) : (
          <p className="line-clamp-2 text-sm" title={roles.join('\n')}>
            {roles.join(', ')}
          </p>
        );
      },
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      enableSorting: false,
      meta: { shrink: true },
      cell: ({ row }) => (
        <RowActions>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Edit ${row.original.name}`}
            title="Edit"
            className="size-8 text-muted-foreground"
            onClick={() => onEdit(row.original)}
          >
            <PenLineIcon className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${row.original.name}`}
            title="Remove"
            className="size-8 text-muted-foreground hover:text-destructive"
            onClick={() => onRemove(row.original)}
          >
            <Trash2Icon className="size-4" />
          </Button>
        </RowActions>
      ),
    },
  ];
}
