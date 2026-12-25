import { useParams } from 'react-router-dom';

import {
  useCompanyDay,
  useEodSubmissionQuery,
  useMyAllAssignmentsQuery,
} from '@/hooks/queries';
import { getApiError } from '@/lib/api-error';

import { EodForm } from './EodSubmitPage';
import { FormMessageCard, FormPage, FormPageSkeleton } from './form-page';

/** Change a report already submitted today; later it is final. */
export default function EodEditPage() {
  const { id } = useParams();
  const { today, isLoading: loadingDay } = useCompanyDay();
  const {
    data: eod,
    error,
    isFetchedAfterMount,
  } = useEodSubmissionQuery(id, { fresh: true });
  // All assignments, so the role still has its name if it ended today.
  const { data: assignments = [], isLoading: loadingAssignments } =
    useMyAllAssignmentsQuery();

  // The form copies the report once, so wait for the latest version of it.
  if (loadingDay || loadingAssignments || !isFetchedAfterMount) {
    return <FormPageSkeleton rows={4} />;
  }

  if (!eod || eod.date !== today) {
    return (
      <FormPage
        title="Edit End of Day Report"
        description="A report can be changed on the day it was submitted"
      >
        <FormMessageCard tone={eod ? 'muted' : 'error'}>
          {eod
            ? 'This report can no longer be changed. An EOD can only be edited on the same day, company time.'
            : getApiError(error, 'Failed to load this report.')}
        </FormMessageCard>
      </FormPage>
    );
  }

  const assignment = assignments.find(a => a._id === eod.assignmentId);
  return (
    <EodForm
      key={eod._id}
      editing={eod}
      editingRole={{
        serviceType: assignment?.serviceType,
        companyName: assignment?.companyName ?? eod.companyName,
      }}
    />
  );
}
