import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useRef } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';

import {
  QK,
  useCompanyDay,
  useEodSubmissionsQuery,
  useWorkEntriesQuery,
} from '@/hooks/queries';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { useMyAssignments } from '@/hooks/useMyAssignments';
import { getApiError } from '@/lib/api-error';
import { calcHours } from '@/lib/time';
import {
  createEodSubmission,
  updateEodSubmission,
} from '@/services/eod-submissions.service';
import type { IEodSubmission } from '@/types/eod-submission';

import { canReplaceRows, rowsFromWorkEntries, sameRows } from './prefill';
import {
  DEFAULT_WORK_ENTRY,
  formFromEod,
  schema,
  type FormData,
} from './schema';

/** The report form: a new one for today, or `editing` one already submitted. */
export function useEodSubmitForm(editing?: IEodSubmission) {
  const navigate = useNavigate();
  /**
   * VAs work from every timezone but report against the **company's** business
   * day, so "today" comes from the backend (company timezone) rather than the
   * device clock. The form never sends a date: the server files the EOD
   * against its own current company day. The device value is only a
   * placeholder until the context resolves.
   */
  const {
    today,
    timezone: companyTimezone,
    isLoading: loadingContext,
  } = useCompanyDay();
  const {
    assignments,
    isLoading: loadingAssignments,
    isError: assignmentsError,
  } = useMyAssignments();
  const { data: eods = [], isLoading: checkingEod } = useEodSubmissionsQuery({
    date: today,
  });
  const submit = useApiMutation({
    mutationFn: ({ assignmentId, ...report }: FormData) =>
      editing
        ? updateEodSubmission({ id: editing._id, ...report })
        : createEodSubmission({ assignmentId, ...report }),
    invalidate: [
      QK.eodSubmissionsAll,
      QK.eodContext,
      ...(editing ? [QK.eodSubmission(editing._id)] : []),
    ],
    successMessage: editing ? 'EOD report updated' : undefined,
    errorMessage: err =>
      getApiError(
        err,
        `Failed to ${editing ? 'save' : 'submit'} EOD. Please try again.`
      ),
  });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: editing
      ? formFromEod(editing)
      : {
          communicatedWithClient: undefined,
          shiftStart: '',
          shiftEnd: '',
          workEntries: [DEFAULT_WORK_ENTRY],
        },
  });

  const {
    fields: workFields,
    append: appendWork,
    remove: removeWork,
    replace: replaceWork,
  } = useFieldArray({ control, name: 'workEntries' });

  const selectedAssignmentId =
    useWatch({ control, name: 'assignmentId' }) ?? '';
  const shiftStart = useWatch({ control, name: 'shiftStart' }) ?? '';
  const shiftEnd = useWatch({ control, name: 'shiftEnd' }) ?? '';
  // Preview only — the server recomputes this from the shift times.
  const hoursWorked = calcHours(shiftStart, shiftEnd);
  const submittedEod = editing
    ? undefined
    : eods.find(
        e => e.assignmentId === selectedAssignmentId && e.date === today
      );

  useEffect(() => {
    if (!editing && assignments.length === 1 && assignments[0]) {
      setValue('assignmentId', assignments[0]._id);
    }
  }, [editing, assignments, setValue]);

  // Today's work log becomes the report's starting rows. Nothing is saved until
  // the VA submits, and rows they have changed are never overwritten. A report
  // being edited keeps its own rows.
  const { data: loggedEntries } = useWorkEntriesQuery(
    { assignmentId: selectedAssignmentId, dateFrom: today, dateTo: today },
    { enabled: !editing && !!selectedAssignmentId }
  );
  const loggedRows = useMemo(
    () =>
      selectedAssignmentId
        ? rowsFromWorkEntries(
            (loggedEntries ?? []).filter(
              e => e.entryDate?.slice(0, 10) === today
            )
          )
        : [],
    [loggedEntries, selectedAssignmentId, today]
  );
  const logLoaded =
    !editing && !!selectedAssignmentId && loggedEntries !== undefined;
  const lastFilled = useRef<FormData['workEntries']>([]);

  useEffect(() => {
    if (!logLoaded) return;
    const current = getValues('workEntries');
    if (!canReplaceRows(current, lastFilled.current)) return;
    const next = loggedRows.length > 0 ? loggedRows : [DEFAULT_WORK_ENTRY];
    if (!sameRows(current, next)) replaceWork(next);
    lastFilled.current = loggedRows;
  }, [logLoaded, loggedRows, getValues, replaceWork]);

  const watchedRows = useWatch({ control, name: 'workEntries' });
  const prefilledCount =
    !editing && loggedRows.length > 0 && sameRows(watchedRows ?? [], loggedRows)
      ? loggedRows.length
      : 0;

  async function onSubmit(data: FormData) {
    // `date` is omitted so the server uses the company's current day, and
    // `hoursWorked` is derived server-side so overnight shifts are not
    // under-counted.
    if (await submit.run(data)) void navigate('/va/eod/history');
  }

  return {
    today,
    companyTimezone,
    assignments,
    loading: loadingAssignments || checkingEod || loadingContext,
    assignmentsError,
    error: submit.error,
    register,
    control,
    setValue,
    errors,
    isSubmitting,
    onFormSubmit: handleSubmit(onSubmit),
    workFields,
    appendWork,
    removeWork,
    hoursWorked,
    submittedEod,
    prefilledCount,
  };
}
