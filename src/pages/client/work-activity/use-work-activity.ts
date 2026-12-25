import { useMemo, useState } from 'react';

import {
  useAllAssignmentsQuery,
  useEodSubmissionsQuery,
  useHiredVasForClientQuery,
  useWorkEntriesQuery,
  useCompanyDay,
} from '@/hooks/queries';
import { useAppSelector } from '@/hooks/store';
import { useDateRange } from '@/hooks/use-date-range';
import type { IAssignment } from '@/types/assignment';

import { buildEodColumns } from './eod-columns';
import { buildWorkColumns } from './work-columns';

export function useWorkActivity() {
  const user = useAppSelector(s => s.auth.user);
  // The default window is the last 30 days; "Clear" returns to it.
  const { today } = useCompanyDay();
  const range = useDateRange(today);
  const { dateFrom, setDateFrom, dateTo, setDateTo } = range;
  const dateWindow = {
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  };
  const assignmentsQuery = useAllAssignmentsQuery();
  const entriesQuery = useWorkEntriesQuery(dateWindow);
  const eodsQuery = useEodSubmissionsQuery(dateWindow);
  const { data: assignments = [], isLoading: loadingAssignments } =
    assignmentsQuery;
  const { data: allEntries = [], isLoading: loadingEntries } = entriesQuery;
  const { data: allEods = [], isLoading: loadingEods } = eodsQuery;
  const { data: hiredVAs = [] } = useHiredVasForClientQuery(
    user?.clientRef ?? undefined
  );
  const isLoading = loadingAssignments || loadingEntries || loadingEods;
  const entriesError = entriesQuery.isError ? entriesQuery.error : null;
  const eodsError = eodsQuery.isError ? eodsQuery.error : null;

  const vaMap = useMemo(() => {
    const m = new Map<string, string>();
    hiredVAs.forEach(v => m.set(v.id, `${v.firstName} ${v.lastName}`));
    return m;
  }, [hiredVAs]);

  const assignmentMap = useMemo(() => {
    const m = new Map<string, string>();
    assignments.forEach(a => m.set(a._id, a.serviceType ?? 'VA Service'));
    return m;
  }, [assignments]);

  const clientMap = useMemo(() => {
    const m = new Map<string, string>();
    assignments.forEach(a => {
      if (a.companyName) m.set(a.clientId, a.companyName);
    });
    return m;
  }, [assignments]);

  const workColumns = useMemo(
    () => buildWorkColumns(vaMap, assignmentMap),
    [vaMap, assignmentMap]
  );
  const eodColumns = useMemo(
    () => buildEodColumns(vaMap, assignmentMap),
    [vaMap, assignmentMap]
  );

  const [assignmentFilter, setAssignmentFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Search matches the VA, the service, or the task text.
  const query = search.trim().toLowerCase();
  const matches = useMemo(
    () => (assignmentId: string, candidateId: string, text: string) => {
      if (!query) return true;
      const va = vaMap.get(candidateId) ?? '';
      const service = assignmentMap.get(assignmentId) ?? '';
      return `${va} ${service} ${text}`.toLowerCase().includes(query);
    },
    [query, vaMap, assignmentMap]
  );

  const filteredEntries = useMemo(
    () =>
      allEntries.filter(e => {
        if (assignmentFilter !== 'all' && e.assignmentId !== assignmentFilter)
          return false;
        if (dateFrom && e.entryDate.slice(0, 10) < dateFrom) return false;
        if (dateTo && e.entryDate.slice(0, 10) > dateTo) return false;
        return matches(
          e.assignmentId,
          e.candidateId,
          `${e.taskCategory} ${e.taskDescription}`
        );
      }),
    [allEntries, dateFrom, dateTo, assignmentFilter, matches]
  );

  const filteredEods = useMemo(
    () =>
      allEods.filter(e => {
        if (assignmentFilter !== 'all' && e.assignmentId !== assignmentFilter)
          return false;
        if (dateFrom && e.date < dateFrom) return false;
        if (dateTo && e.date > dateTo) return false;
        const tasks =
          e.workEntries && e.workEntries.length > 0
            ? e.workEntries.map(w => w.task).join(' ')
            : (e.summaryOfWork ?? '');
        return matches(e.assignmentId, e.candidateId, tasks);
      }),
    [allEods, dateFrom, dateTo, assignmentFilter, matches]
  );

  function clearFilters() {
    setSearch('');
    setAssignmentFilter('all');
    range.reset();
  }

  const hasActiveFilters =
    search !== '' || assignmentFilter !== 'all' || range.isChanged;
  const multipleAssignments = assignments.length > 1;

  function assignmentLabel(a: IAssignment): string {
    const name = vaMap.get(a.candidateId);
    return name
      ? `${name} — ${a.serviceType ?? 'VA Service'}`
      : (a.serviceType ?? 'VA Service');
  }

  return {
    assignments,
    isLoading,
    entriesError,
    eodsError,
    vaMap,
    assignmentMap,
    clientMap,
    workColumns,
    eodColumns,
    filteredEntries,
    filteredEods,
    search,
    setSearch,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    assignmentFilter,
    setAssignmentFilter,
    clearFilters,
    hasActiveFilters,
    multipleAssignments,
    assignmentLabel,
  };
}
