import { PlusIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { Page, PageHeader, PageSection } from '@/components/shared/PageLayout';
import { Button } from '@/components/ui/button';
import { QK, useWorkCategoriesQuery } from '@/hooks/queries';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { getApiError } from '@/lib/api-error';
import { deleteWorkCategory } from '@/services/work-categories.service';
import type { IWorkCategory } from '@/types/work-category';

import { buildWorkCategoryColumns } from './work-categories/columns';
import { WorkCategoryDialog } from './work-categories/WorkCategoryDialog';

export default function WorkCategoriesPage() {
  const { data, isLoading, isError, error } = useWorkCategoriesQuery();
  const [editing, setEditing] = useState<IWorkCategory | 'new' | null>(null);
  const [removing, setRemoving] = useState<IWorkCategory | null>(null);

  const remove = useApiMutation({
    mutationFn: deleteWorkCategory,
    invalidate: [QK.workCategoriesAll],
    successMessage: 'Category removed.',
    errorMessage: err =>
      getApiError(err, 'Failed to remove the category. Please try again.'),
    toastError: true,
  });

  const columns = useMemo(
    () =>
      buildWorkCategoryColumns({
        roleClients: data?.roleClients ?? {},
        onEdit: setEditing,
        onRemove: setRemoving,
      }),
    [data?.roleClients]
  );

  return (
    <Page
      overlays={
        <>
          {editing && (
            <WorkCategoryDialog
              category={editing === 'new' ? undefined : editing}
              roles={data?.roles ?? []}
              roleClients={data?.roleClients ?? {}}
              onClose={() => setEditing(null)}
            />
          )}
          <ConfirmDialog
            open={removing !== null}
            title="Remove category"
            description={
              removing
                ? `VAs will no longer see "${removing.name}". Work already logged under it stays as it is.`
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
          title="Work Categories"
          description="What VAs can pick in Log Work, by job role"
          actions={
            <Button
              size="sm"
              disabled={!data}
              onClick={() => setEditing('new')}
            >
              <PlusIcon className="size-4" />
              Add Category
            </Button>
          }
        />
        <DataTable
          columns={columns}
          data={data?.categories ?? []}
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
