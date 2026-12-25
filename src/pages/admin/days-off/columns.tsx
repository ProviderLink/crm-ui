import type { ColumnDef } from '@tanstack/react-table';
import { PenLineIcon, Trash2Icon } from 'lucide-react';

import { Pill, type PillTone } from '@/components/shared/Pill';
import { RowActions } from '@/components/shared/RowActions';
import { Button } from '@/components/ui/button';
import { formatDateKeyLong } from '@/lib/time';
import { DAY_OFF_LABELS, type DayOffType, type IDayOff } from '@/types/day-off';

const TONE: Record<DayOffType, PillTone> = {
  holiday: 'info',
  leave: 'neutral',
  excused: 'neutral',
};

/** "Jan 1, 2027", or "Jan 1, 2027 – Jan 4, 2027". */
export const formatDays = ({ from, to }: Pick<IDayOff, 'from' | 'to'>) =>
  from === to
    ? formatDateKeyLong(from)
    : `${formatDateKeyLong(from)} – ${formatDateKeyLong(to)}`;

/** The VA, the chosen clients, or every client. */
export const whoIsOff = ({ type, va, clients }: IDayOff): string => {
  if (type !== 'holiday') return va?.name ?? '—';
  return clients.map(c => c.name).join(', ') || 'every client';
};

export function buildDayOffColumns({
  onEdit,
  onRemove,
}: {
  onEdit: (dayOff: IDayOff) => void;
  onRemove: (dayOff: IDayOff) => void;
}): ColumnDef<IDayOff>[] {
  return [
    {
      accessorKey: 'from',
      header: 'Days',
      size: 230,
      cell: ({ row }) => (
        <span className="text-sm font-medium whitespace-nowrap">
          {formatDays(row.original)}
        </span>
      ),
    },
    {
      accessorKey: 'type',
      header: 'Type',
      size: 110,
      cell: ({ row }) => (
        <Pill tone={TONE[row.original.type]}>
          {DAY_OFF_LABELS[row.original.type]}
        </Pill>
      ),
    },
    {
      id: 'who',
      accessorFn: whoIsOff,
      header: 'Who',
      size: 260,
      cell: ({ row }) => {
        const who = whoIsOff(row.original);
        return row.original.type === 'holiday' &&
          row.original.clients.length === 0 ? (
          <span className="text-sm text-muted-foreground">Every client</span>
        ) : (
          <p className="line-clamp-2 text-sm" title={who}>
            {who}
          </p>
        );
      },
    },
    {
      accessorKey: 'note',
      header: () => <span className="normal-case">Note</span>,
      enableSorting: false,
      meta: { fill: true },
      cell: ({ row }) => (
        <p className="line-clamp-2 text-sm break-words text-muted-foreground">
          {row.original.note || '—'}
        </p>
      ),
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
            aria-label={`Edit ${formatDays(row.original)}`}
            title="Edit"
            className="size-8 text-muted-foreground"
            onClick={() => onEdit(row.original)}
          >
            <PenLineIcon className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${formatDays(row.original)}`}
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
