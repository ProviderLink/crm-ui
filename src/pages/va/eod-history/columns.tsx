import type { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from 'lucide-react';

import { RowActions } from '@/components/shared/RowActions';
import { InitialsTile } from '@/components/shared/badges';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { IEodSubmission } from '@/types/eod-submission';

import { TaskSummary } from '@/features/eod/TaskSummary';
import { formatDate } from '@/lib/format';

export function buildEodHistoryColumns({
  clientMap,
  assignmentMap,
  today,
  onEdit,
  onDelete,
}: {
  clientMap: Map<string, string>;
  assignmentMap: Map<string, string>;
  /** The company day; only its reports can still be edited. */
  today: string;
  onEdit: (eod: IEodSubmission) => void;
  onDelete: (eod: IEodSubmission) => void;
}): ColumnDef<IEodSubmission>[] {
  return [
    {
      accessorKey: 'clientId',
      header: 'Client',
      size: 250,
      cell: ({ row }) => {
        const client = clientMap.get(row.original.clientId) ?? '—';
        const service = assignmentMap.get(row.original.assignmentId) ?? '—';
        return (
          <div className="flex items-center gap-3">
            <InitialsTile name={client} />
            <div>
              <p className="text-sm font-medium whitespace-nowrap">{client}</p>
              <p className="text-xs whitespace-nowrap text-muted-foreground">
                {service}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'date',
      header: 'Date',
      size: 125,
      cell: ({ getValue }) => (
        <span className="text-sm whitespace-nowrap">
          {formatDate(getValue<string>())}
        </span>
      ),
    },
    {
      // Hours on top, the shift window underneath.
      accessorKey: 'hoursWorked',
      header: 'Hours',
      size: 130,
      cell: ({ row }) => {
        const { shiftStart, shiftEnd, hoursWorked } = row.original;
        return (
          <div className="inline-block rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-1 whitespace-nowrap">
            <p className="text-sm tabular-nums">{hoursWorked}h</p>
            <p className="text-xs tabular-nums text-muted-foreground">
              {shiftStart ?? '—'} – {shiftEnd ?? '—'}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: 'summaryOfWork',
      header: () => <span className="normal-case">Summary</span>,
      enableSorting: false,
      // Text wraps rather than truncating; never squeezed below a readable width.
      meta: {
        fill: true,
        thClassName: 'min-w-[16rem]',
        cellClassName: 'min-w-[16rem]',
      },
      cell: ({ row }) => <TaskSummary eod={row.original} />,
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      enableSorting: false,
      meta: { shrink: true },
      cell: ({ row }) => (
        <RowActions>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="size-8 text-muted-foreground"
                aria-label="EOD actions"
              >
                <MoreHorizontalIcon className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {row.original.date === today && (
                <DropdownMenuItem onSelect={() => onEdit(row.original)}>
                  <PencilIcon className="size-4" />
                  Edit
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => onDelete(row.original)}
              >
                <Trash2Icon className="size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </RowActions>
      ),
    },
  ];
}
