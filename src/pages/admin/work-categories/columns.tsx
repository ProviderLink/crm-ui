import type { ColumnDef } from '@tanstack/react-table';
import { PenLineIcon, Trash2Icon } from 'lucide-react';

import { RowActions } from '@/components/shared/RowActions';
import { Button } from '@/components/ui/button';
import type { IRoleType, IWorkCategory } from '@/types/work-category';

export function buildWorkCategoryColumns({
  roleTypes,
  onEdit,
  onRemove,
}: {
  roleTypes: IRoleType[];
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
        const { scope, roleTypeIds } = row.original;
        if (scope !== 'roles')
          return (
            <span className="text-sm text-muted-foreground">
              {scope === 'all' ? 'Every role' : 'Chosen assignments only'}
            </span>
          );
        const names = roleTypes
          .filter(r => roleTypeIds.includes(r._id))
          .map(r => r.name);
        return (
          <p className="line-clamp-2 text-sm" title={names.join('\n')}>
            {names.join(', ')}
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
