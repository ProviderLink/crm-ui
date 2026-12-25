import { useAppSelector } from '@/hooks/store';
import {
  getAccountManagers,
  getCrmAccountsList,
  getCrmUsersByRole,
} from '@/services/account-managers.service';
import { getDashboardStats } from '@/services/admin.service';
import {
  getAllAssignments,
  getAssignment,
  getAssignmentTasks,
  getMyAllAssignments,
  getMyAssignments,
} from '@/services/assignments.service';
import { getAtsClients, getAtsVAs } from '@/services/ats.service';
import {
  getClientAccount,
  getClientAccounts,
  getHiredVasForClient,
  getProvisionedClients,
} from '@/services/client-accounts.service';
import {
  getEodContext,
  getEodSubmission,
  getEodSubmissions,
} from '@/services/eod-submissions.service';
import {
  getReview,
  getReviews,
  type IReviewFilters,
} from '@/services/performance-reviews.service';
import { listNotes } from '@/services/notes.service';
import { getScorecards } from '@/services/scorecards.service';
import { getSurveyReminders } from '@/services/survey-reminders.service';
import {
  getVaAssignments,
  getVaProfile,
  getVaProfiles,
} from '@/services/va-profiles.service';
import {
  getDaysOff,
  getDaysOffByAssignment,
} from '@/services/days-off.service';
import {
  getAssignmentCategories,
  getWorkCategories,
} from '@/services/work-categories.service';
import { getWorkEntries } from '@/services/work-entries.service';
import type { IAssignment } from '@/types/assignment';
import type { IPerformanceReview } from '@/types/performance-review';
import { dayOffKey } from '@/lib/compliance';
import { todayString } from '@/lib/time';
import { useQuery, useQueryClient } from '@tanstack/react-query';

/** Return the current user's ID, scoped per login session to prevent cache pollution. */
function useUserId(): string | undefined {
  return useAppSelector(s => s.auth.user?.id);
}

export const QK = {
  workEntries: (uid?: string) => ['work-entries', uid ?? 'anon'] as const,
  eodSubmissions: (uid?: string) => ['eod-submissions', uid ?? 'anon'] as const,
  myAssignments: (uid?: string) =>
    ['assignments', 'my', uid ?? 'anon'] as const,
  myAllAssignments: (uid?: string) =>
    ['assignments', 'my-all', uid ?? 'anon'] as const,
  allAssignments: (uid?: string) =>
    ['assignments', 'all', uid ?? 'anon'] as const,
  atsVAs: ['ats', 'vas'] as const,
  atsClients: ['ats', 'clients'] as const,
  accountManagers: ['account-managers'] as const,
  activeAccountManagers: ['account-managers', 'active'] as const,
  crmVaUsers: ['crm-users', 'va'] as const,
  crmClientUsers: ['crm-users', 'client'] as const,
  crmAdminUsers: ['crm-users', 'admin'] as const,
  dashboardStats: ['dashboard-stats'] as const,
  surveyReminders: ['survey-reminders'] as const,
  provisionedClients: ['client-accounts', 'provisioned'] as const,
  scorecards: (vaId?: string) => ['scorecards', vaId ?? 'all'] as const,
  hiredVasForClient: (clientId?: string) =>
    ['hired-vas', clientId ?? 'none'] as const,
  eodSubmission: (id: string) => ['eod-submission', id] as const,
  // Prefixes, for invalidating every query of a kind at once.
  workEntriesAll: ['work-entries'] as const,
  daysOffAll: ['days-off'] as const,
  daysOff: ['days-off', 'list'] as const,
  daysOffByAssignment: (uid: string | undefined, from: string, to: string) =>
    ['days-off', 'by-assignment', uid ?? 'anon', from, to] as const,
  workCategoriesAll: ['work-categories'] as const,
  workCategories: ['work-categories', 'list'] as const,
  assignmentCategories: (assignmentId?: string) =>
    ['work-categories', 'assignment', assignmentId ?? 'none'] as const,
  eodSubmissionsAll: ['eod-submissions'] as const,
  assignmentsAll: ['assignments'] as const,
  assignmentLists: ['assignments', 'all'] as const,
  scorecardsAll: ['scorecards'] as const,
  assignmentTasks: (id?: string) =>
    ['assignments', 'tasks', id ?? 'none'] as const,
  assignmentDetail: (id: string) => ['assignments', 'detail', id] as const,
  clientAccount: (clientId?: string) =>
    ['client-account', clientId ?? 'none'] as const,
  clientAccountsList: ['client-accounts-list'] as const,
  clientAssignments: (clientId?: string) =>
    ['client-assignments', clientId ?? 'none'] as const,
  clientAssignmentsAll: ['client-assignments'] as const,
  vaProfile: (vaId?: string | null) => ['va-profile', vaId ?? 'none'] as const,
  vaProfilesList: ['va-profiles-list'] as const,
  vaAssignments: (vaId?: string | null) =>
    ['va-assignments', vaId ?? 'none'] as const,
  vaAssignmentsAll: ['va-assignments'] as const,
  crmAccountsList: ['crm-accounts-list'] as const,
  adminNotes: (subject: 'client' | 'va', id: string) =>
    ['admin-notes', subject, id] as const,
  eodContext: ['eod-context'] as const,
  performanceReviews: (filters?: IReviewFilters) =>
    ['performance-reviews', filters ?? {}] as const,
  performanceReview: (id: string) => ['performance-reviews', id] as const,
};

/**
 * Every query that shows an assignment or a count of them: the lists, the
 * detail drawer, and the per-client and per-VA profile counts.
 */
export const ASSIGNMENT_KEYS = [
  QK.assignmentsAll,
  QK.clientAssignmentsAll,
  QK.vaAssignmentsAll,
] as const;

export function useWorkEntriesQuery(
  filters?: {
    assignmentId?: string;
    candidateId?: string;
    clientId?: string;
    dateFrom?: string;
    dateTo?: string;
  },
  options?: { enabled?: boolean }
) {
  const uid = useUserId();
  return useQuery({
    queryKey: [...QK.workEntries(uid), filters ?? {}],
    queryFn: () => getWorkEntries(filters),
    enabled: !!uid && (options?.enabled ?? true),
  });
}

export function useEodSubmissionsQuery(filters?: {
  assignmentId?: string;
  candidateId?: string;
  clientId?: string;
  date?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  const uid = useUserId();
  return useQuery({
    queryKey: [...QK.eodSubmissions(uid), filters ?? {}],
    queryFn: () => getEodSubmissions(filters),
    enabled: !!uid,
  });
}

export function useEodSubmissionQuery(
  id?: string,
  /** `fresh` reloads on opening, for a form that must not start from a cache. */
  options?: { fresh?: boolean }
) {
  return useQuery({
    queryKey: QK.eodSubmission(id ?? 'none'),
    queryFn: () => getEodSubmission(id!),
    enabled: !!id,
    ...(options?.fresh ? { refetchOnMount: 'always' as const } : {}),
  });
}

/**
 * The company's current business day, from the server (company timezone).
 *
 * The key only changes at the company's midnight, so it is refreshed every few
 * minutes and when the tab regains focus: a tab left open overnight must not
 * keep showing yesterday.
 */
export function useEodContextQuery() {
  const uid = useUserId();
  return useQuery({
    queryKey: QK.eodContext,
    queryFn: getEodContext,
    enabled: !!uid,
    staleTime: 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

/**
 * "Today" for the whole app: the company's business day, not the device's, so
 * VAs in any timezone and their managers work on the same calendar. Falls back
 * to the device date only until the server has answered (or if it cannot).
 */
export function useCompanyDay() {
  const { data, isLoading } = useEodContextQuery();
  return {
    today: data?.dateKey ?? todayString(),
    timezone: data?.timezone ?? null,
    isLoading,
  };
}

export function useMyAssignmentsQuery() {
  const uid = useUserId();
  return useQuery({
    queryKey: QK.myAssignments(uid),
    queryFn: () => getMyAssignments(),
    enabled: !!uid,
  });
}

export function useMyAllAssignmentsQuery() {
  const uid = useUserId();
  return useQuery({
    queryKey: QK.myAllAssignments(uid),
    queryFn: () => getMyAllAssignments(),
    enabled: !!uid,
  });
}

export function useAllAssignmentsQuery(
  accountManagerId?: string,
  enabled = true
) {
  const uid = useUserId();
  return useQuery({
    queryKey: [...QK.allAssignments(uid), accountManagerId ?? 'all'],
    queryFn: () =>
      getAllAssignments(accountManagerId ? { accountManagerId } : {}),
    enabled: !!uid && enabled,
  });
}

export function useAtsVAsQuery() {
  return useQuery({ queryKey: QK.atsVAs, queryFn: getAtsVAs });
}

export function useAtsClientsQuery() {
  return useQuery({ queryKey: QK.atsClients, queryFn: getAtsClients });
}

/**
 * `enabled: false` for callers that are not allowed to list users (account
 * managers lack team.read), so the request is never made instead of 403ing.
 */
export function useAccountManagersQuery(enabled = true) {
  return useQuery({
    queryKey: QK.accountManagers,
    queryFn: () => getAccountManagers(),
    enabled,
  });
}

export function useActiveAccountManagersQuery(enabled = true) {
  return useQuery({
    queryKey: QK.activeAccountManagers,
    queryFn: () => getAccountManagers(true),
    enabled,
  });
}

export function useCrmVaUsersQuery() {
  return useQuery({
    queryKey: QK.crmVaUsers,
    queryFn: () => getCrmUsersByRole('va'),
  });
}

export function useCrmClientUsersQuery() {
  return useQuery({
    queryKey: QK.crmClientUsers,
    queryFn: () => getCrmUsersByRole('client'),
  });
}

export function useCrmAdminUsersQuery(enabled = true) {
  return useQuery({
    queryKey: QK.crmAdminUsers,
    queryFn: () => getCrmUsersByRole('admin'),
    enabled,
  });
}

export function useDashboardStatsQuery() {
  return useQuery({ queryKey: QK.dashboardStats, queryFn: getDashboardStats });
}

export function useSurveyRemindersQuery() {
  return useQuery({
    queryKey: QK.surveyReminders,
    queryFn: getSurveyReminders,
  });
}

export function useProvisionedClientsQuery() {
  return useQuery({
    queryKey: QK.provisionedClients,
    queryFn: getProvisionedClients,
  });
}

export function useHiredVasForClientQuery(clientId?: string) {
  return useQuery({
    queryKey: QK.hiredVasForClient(clientId),
    queryFn: () => getHiredVasForClient(clientId!),
    enabled: !!clientId,
  });
}

/** Scorecards are admin/AM only; pass `enabled = false` for other roles. */
export function useScorecardsQuery(vaId?: string, enabled = true) {
  return useQuery({
    queryKey: QK.scorecards(vaId),
    queryFn: () => getScorecards(vaId),
    enabled,
  });
}

export function usePerformanceReviewsQuery(filters?: IReviewFilters) {
  return useQuery({
    queryKey: QK.performanceReviews(filters),
    queryFn: () => getReviews(filters),
  });
}

export function usePerformanceReviewQuery(id: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: QK.performanceReview(id),
    queryFn: () => getReview(id),
    enabled: !!id,
    // The list already holds this review, so show that copy straight away
    // instead of a spinner; the full fetch then replaces it.
    placeholderData: () =>
      queryClient
        .getQueriesData<IPerformanceReview[]>({
          queryKey: ['performance-reviews'],
        })
        .flatMap(([, rows]) => (Array.isArray(rows) ? rows : []))
        .find(r => r.id === id),
  });
}

/** Every assignment of one client (for the client profile counts). */
export function useClientAssignmentsQuery(clientId?: string) {
  return useQuery({
    queryKey: QK.clientAssignments(clientId),
    queryFn: () => getAllAssignments({ clientId }),
    enabled: !!clientId,
  });
}

/**
 * One assignment. The lists already hold it, so a copy found there is shown
 * straight away while the full fetch runs.
 */
export function useAssignmentQuery(id: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: QK.assignmentDetail(id),
    queryFn: () => getAssignment(id),
    placeholderData: () =>
      queryClient
        .getQueriesData<IAssignment[]>({ queryKey: QK.assignmentsAll })
        .flatMap(([, rows]) => (Array.isArray(rows) ? rows : []))
        .find(r => r._id === id),
  });
}

/** A client's CRM profile; `null` when it has none yet. */
export function useClientAccountQuery(clientId?: string) {
  return useQuery({
    queryKey: QK.clientAccount(clientId),
    queryFn: () => getClientAccount(clientId!),
    enabled: !!clientId,
  });
}

export function useClientAccountsQuery() {
  return useQuery({
    queryKey: QK.clientAccountsList,
    queryFn: getClientAccounts,
  });
}

export function useVaProfileQuery(vaId?: string | null) {
  return useQuery({
    queryKey: QK.vaProfile(vaId),
    queryFn: () => getVaProfile(vaId!),
    enabled: !!vaId,
  });
}

export function useVaProfilesQuery() {
  return useQuery({ queryKey: QK.vaProfilesList, queryFn: getVaProfiles });
}

export function useVaAssignmentsQuery(vaId?: string | null) {
  return useQuery({
    queryKey: QK.vaAssignments(vaId),
    queryFn: () => getVaAssignments(vaId!),
    enabled: !!vaId,
  });
}

/** Clients and VAs the caller may see (all for admins, own for managers). */
/** Every day off, and who one can be set for (admin only). */
export function useDaysOffQuery() {
  return useQuery({ queryKey: QK.daysOff, queryFn: getDaysOff });
}

const NO_DAYS_OFF: ReadonlySet<string> = new Set();
const toDayOffKeys = (byAssignment: Record<string, string[]>) =>
  new Set(
    Object.entries(byAssignment).flatMap(([id, days]) =>
      days.map(day => dayOffKey(id, day))
    )
  );

/**
 * Holidays, leave and excused days of the caller's assignments, for
 * `isReportDue`. Empty until loaded.
 */
export function useDaysOff(from: string, to: string = from) {
  const uid = useUserId();
  const { data, isLoading, error } = useQuery({
    queryKey: QK.daysOffByAssignment(uid, from, to),
    queryFn: () => getDaysOffByAssignment({ from, to }),
    enabled: !!uid,
    select: toDayOffKeys,
  });
  return { daysOff: data ?? NO_DAYS_OFF, isLoading, error };
}

/** The categories and the roles they can be limited to (admin only). */
export function useWorkCategoriesQuery() {
  return useQuery({
    queryKey: QK.workCategories,
    queryFn: getWorkCategories,
  });
}

/**
 * What a VA may log on an assignment. Asked for again each time a form opens,
 * so a category an admin just added or removed is not missed.
 */
export function useAssignmentCategoriesQuery(assignmentId?: string) {
  return useQuery({
    queryKey: QK.assignmentCategories(assignmentId),
    queryFn: () => getAssignmentCategories(assignmentId!),
    enabled: !!assignmentId,
    refetchOnMount: 'always',
  });
}

/** Tasks from the job post of one of the VA's assignments. */
export function useAssignmentTasksQuery(assignmentId?: string) {
  return useQuery({
    queryKey: QK.assignmentTasks(assignmentId),
    queryFn: () => getAssignmentTasks(assignmentId!),
    enabled: !!assignmentId,
  });
}

export function useCrmAccountsListQuery() {
  return useQuery({
    queryKey: QK.crmAccountsList,
    queryFn: getCrmAccountsList,
  });
}

/** Internal notes thread of a client or VA (staff only). */
export function useNotesQuery(
  subject: 'client' | 'va',
  subjectId: string | null | undefined,
  enabled: boolean
) {
  return useQuery({
    queryKey: QK.adminNotes(subject, subjectId ?? 'none'),
    queryFn: () => listNotes(subject, subjectId!),
    enabled: !!subjectId && enabled,
  });
}
