import { PlusIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { Page, PageHeader, PageSection } from '@/components/shared/PageLayout';
import { Button } from '@/components/ui/button';
import { QK, useDaysOffQuery } from '@/hooks/queries';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { getApiError } from '@/lib/api-error';
import { deleteDayOff } from '@/services/days-off.service';
import type { IDayOff } from '@/types/day-off';

import { buildDayOffColumns, formatDays, whoIsOff } from './days-off/columns';
import { DayOffDialog } from './days-off/DayOffDialog';

export default function DaysOffPage() {
  const { data, isLoading, isError, error } = useDaysOffQuery();
  const [editing, setEditing] = useState<IDayOff | 'new' | null>(null);
  const [removing, setRemoving] = useState<IDayOff | null>(null);

  const remove = useApiMutation({
    mutationFn: deleteDayOff,
    invalidate: [QK.daysOffAll, QK.dashboardStats],
    successMessage: 'Day off removed.',
    errorMessage: err =>
      getApiError(err, 'Failed to remove the day off. Please try again.'),
    toastError: true,
  });

  const columns = useMemo(
    () => buildDayOffColumns({ onEdit: setEditing, onRemove: setRemoving }),
    []
  );

  return (
    <Page
      overlays={
        <>
          {editing && (
            <DayOffDialog
              dayOff={editing === 'new' ? undefined : editing}
              clients={data?.clients ?? []}
              vas={data?.vas ?? []}
              onClose={() => setEditing(null)}
            />
          )}
          <ConfirmDialog
            open={removing !== null}
            title="Remove day off"
            description={
              removing
                ? `EOD reports will be due again on ${formatDays(removing)} for ${whoIsOff(removing)}.`
                : ''
            }
            confirmLabel="Remove"
            onConfirm={async () => {
              if (removing) await remove.run(removing._id);
              setRemoving(null);
            }}
            onCancel={() => setRemoving(null)}
          />
        </>
      }
    >
      <PageSection>
        <PageHeader
          title="Days Off"
          description="Holidays, leave and excused days, when no EOD is due. Weekends are already off."
          actions={
            <Button
              size="sm"
              disabled={!data}
              onClick={() => setEditing('new')}
            >
              <PlusIcon className="size-4" />
              Add Day Off
            </Button>
          }
        />
        <DataTable
          columns={columns}
          data={data?.daysOff ?? []}
          isLoading={isLoading}
          isError={isError}
          error={error}
          pageSize={25}
          onRowClick={setEditing}
        />
      </PageSection>
    </Page>
  );
}
