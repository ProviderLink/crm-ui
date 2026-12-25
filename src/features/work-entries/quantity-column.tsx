import type { ColumnDef } from '@tanstack/react-table';

import type { IWorkEntry } from '@/types/work-entry';

/** How many were done; a dash on entries logged before it was asked. */
export const quantityColumn: ColumnDef<IWorkEntry> = {
  accessorKey: 'quantity',
  header: 'Qty',
  size: 70,
  cell: ({ row }) => (
    <span className="text-sm tabular-nums">{row.original.quantity ?? '—'}</span>
  ),
};
