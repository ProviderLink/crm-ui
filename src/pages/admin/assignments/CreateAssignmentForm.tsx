import { zodResolver } from '@hookform/resolvers/zod';
import { Briefcase, CalendarDays, Users2 } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { DatePickerField } from '@/components/ui/date-picker-field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useHiredVasForClientQuery } from '@/hooks/queries';
import { AssignmentCategoriesSection } from '@/features/assignments/AssignmentCategoriesSection';
import {
  AccountManagerField,
  FormErrorBanner,
  FormFooter,
  NotesSection,
  ServiceFields,
  WeeklyHoursField,
} from '@/features/assignments/form-fields';
import { getApiError } from '@/lib/api-error';
import type { CategoryChanges } from '@/lib/work-categories';
import { type IAccountManager } from '@/types/user';
import { createAssignment } from '@/services/assignments.service';
import type { VaHireSummary } from '@/services/client-accounts.service';
import { type IAssignment } from '@/types/assignment';
import { Section } from '@/components/shared/form-layout';
import { Field } from '@/components/shared/form-layout';

const createSchema = z
  .object({
    clientId: z.string().min(1, 'Client is required'),
    candidateId: z.string().min(1, 'Virtual assistant is required'),
    accountManagerId: z.string().min(1, 'Account manager is required'),
    serviceType: z
      .string()
      .min(1, 'Service type is required')
      .max(100, 'Max 100 characters'),
    roleTypeId: z.string().min(1, 'Role type is required'),
    weeklyHours: z
      .number({ message: 'Enter the hours per week' })
      .min(1, 'At least 1 hour')
      .max(60, 'At most 60 hours'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().optional(),
    status: z.enum(['active', 'on_hold', 'ended']),
    notes: z.string().optional(),
  })
  .refine(d => !d.endDate || d.endDate >= d.startDate, {
    message: 'End date must be on or after the start date',
    path: ['endDate'],
  });
type CreateFormData = z.infer<typeof createSchema>;

/** "Filled from the ATS hire: Virtual Bookkeeper · hired Mar 12, 2026 · 45 h a week" */
function hireHint(hire: VaHireSummary): string {
  const parts = [
    hire.jobTitle,
    hire.startDate
      ? `hired ${new Date(`${hire.startDate}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
      : null,
    hire.weeklyHours
      ? `${hire.weeklyHours} h a week`
      : 'no office hours in the ATS',
  ].filter(Boolean);
  return `Filled from the ATS hire: ${parts.join(' · ')}. You can change any of it.`;
}

export function CreateAssignmentForm({
  clients,
  assignments,
  team,
  onSuccess,
  onClose,
}: {
  clients: { clientId: string; companyName: string }[];
  assignments: IAssignment[];
  team: IAccountManager[];
  onSuccess: () => void;
  onClose: () => void;
}) {
  const {
    register,
    handleSubmit,
    control,
    setValue,
    getFieldState,
    formState: { errors, isSubmitting, isValid },
  } = useForm<CreateFormData>({
    resolver: zodResolver(createSchema),
    mode: 'onChange',
    defaultValues: { status: 'active', weeklyHours: 40 },
  });

  const selectedClientId = useWatch({ control, name: 'clientId' });
  const { data: hiredVas = [], isLoading: vasLoading } =
    useHiredVasForClientQuery(selectedClientId || undefined);
  // Someone who has left cannot be assigned again.
  const clientVas = hiredVas.filter(v => v.isCurrent !== false);

  // Open (active / on hold) assignments: a VA may work for several clients,
  // but only once per client, so the same pair is blocked here and on the
  // server.
  const openAssignments = assignments.filter(
    a => a.status === 'active' || a.status === 'on_hold'
  );
  const assignedHere = new Set(
    openAssignments
      .filter(a => a.clientId === selectedClientId)
      .map(a => a.candidateId)
  );
  const assignedElsewhere = new Set(
    openAssignments
      .filter(a => a.clientId !== selectedClientId)
      .map(a => a.candidateId)
  );

  const selectedCandidateId = useWatch({ control, name: 'candidateId' });
  const selectedHire =
    clientVas.find(v => v.id === selectedCandidateId)?.hire ?? null;

  /**
   * Fills start date, service type and weekly hours from the VA's ATS hire.
   * A field the admin has already typed in is left alone.
   */
  function prefillFromHire(candidateId: string) {
    const hire = clientVas.find(v => v.id === candidateId)?.hire;
    if (!hire) return;
    const opts = { shouldValidate: true, shouldDirty: false } as const;
    const untouched = (name: 'startDate' | 'serviceType' | 'weeklyHours') =>
      !getFieldState(name).isDirty;
    if (hire.startDate && untouched('startDate'))
      setValue('startDate', hire.startDate, opts);
    if (hire.jobTitle && untouched('serviceType'))
      setValue('serviceType', hire.jobTitle.slice(0, 100), opts);
    if (hire.weeklyHours && untouched('weeklyHours'))
      setValue('weeklyHours', hire.weeklyHours, opts);
  }

  const roleTypeId = useWatch({ control, name: 'roleTypeId' });
  const [categoryChanges, setCategoryChanges] = useState<CategoryChanges>({
    extraCategoryIds: [],
    hiddenCategoryIds: [],
  });
  const [serverError, setServerError] = useState('');

  async function onSubmit(data: CreateFormData) {
    setServerError('');
    try {
      const { startDate, endDate, ...rest } = data;
      await createAssignment({
        ...rest,
        ...categoryChanges,
        // The backend takes a plain YYYY-MM-DD date, as the date input gives.
        startDate,
        endDate: endDate || undefined,
      });
      onSuccess();
    } catch (err: unknown) {
      setServerError(
        getApiError(err, 'Failed to create assignment. Please try again.')
      );
    }
  }

  // No eligible clients: CRM access is determined by crmProfile presence
  if (clients.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-muted/20 py-10 text-center">
          <Users2 size={28} className="text-muted-foreground/40" />
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              No eligible clients
            </p>
            <p className="mt-1 text-xs text-muted-foreground/60">
              A client appears here once an admin has provisioned its CRM access
              in the ATS (Clients → open the client → CRM access). VAs hired in
              the ATS are assigned automatically.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-10 rounded-xl border border-border px-4 text-sm text-muted-foreground transition-colors hover:border-input hover:text-foreground"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError && <FormErrorBanner message={serverError} />}

      {/* ── People ── */}
      <Section icon={<Users2 size={14} />} title="People">
        <Field label="Client" error={errors.clientId?.message}>
          <Controller
            control={control}
            name="clientId"
            render={({ field }) => (
              <Select
                value={field.value || undefined}
                onValueChange={v => {
                  field.onChange(v);
                  setValue('candidateId', '', { shouldValidate: false });
                }}
              >
                <SelectTrigger className="rounded-xl border-input h-10">
                  <SelectValue placeholder="Select client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map(c => (
                    <SelectItem key={c.clientId} value={c.clientId}>
                      {c.companyName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <Field
          label="Virtual Assistant"
          error={errors.candidateId?.message}
          hint={
            !selectedClientId
              ? 'Select a client first'
              : vasLoading
                ? 'Loading VAs…'
                : clientVas.length === 0
                  ? 'No VAs are hired for this client in the ATS'
                  : selectedHire
                    ? hireHint(selectedHire)
                    : 'Only VAs hired for this client in the ATS are listed'
          }
        >
          <Controller
            control={control}
            name="candidateId"
            render={({ field }) => (
              <Select
                value={field.value || undefined}
                onValueChange={v => {
                  field.onChange(v);
                  prefillFromHire(v);
                }}
                disabled={
                  !selectedClientId || vasLoading || clientVas.length === 0
                }
              >
                <SelectTrigger className="rounded-xl border-input h-10">
                  <SelectValue
                    placeholder={
                      selectedClientId ? 'Select VA' : 'Select client first'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {clientVas.map(v => {
                    const here = assignedHere.has(v.id);
                    const elsewhere = assignedElsewhere.has(v.id);
                    return (
                      <SelectItem key={v.id} value={v.id} disabled={here}>
                        <span className="flex items-center gap-2">
                          {v.firstName} {v.lastName}
                          <span
                            className={
                              'ml-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] rounded px-1.5 py-0.5 bg-white/[0.04] ring-1 ring-[rgba(255,255,255,0.08)] ' +
                              (here || elsewhere
                                ? 'text-text-secondary'
                                : 'text-text-tertiary')
                            }
                          >
                            {here
                              ? 'Already assigned here'
                              : elsewhere
                                ? 'Also on other clients'
                                : 'Free'}
                          </span>
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <AccountManagerField
          control={control}
          team={team}
          error={errors.accountManagerId?.message}
        />
      </Section>

      {/* ── Service ── */}
      <Section icon={<Briefcase size={14} />} title="Service">
        <ServiceFields
          control={control}
          register={register}
          serviceTypeError={errors.serviceType?.message}
          statusError={errors.status?.message}
          statuses={[
            { value: 'active', label: 'Active' },
            { value: 'on_hold', label: 'On Hold' },
          ]}
          maxLength={100}
        />

        <WeeklyHoursField
          register={register}
          error={errors.weeklyHours?.message}
        />
      </Section>

      <AssignmentCategoriesSection
        roleTypeId={roleTypeId}
        onRoleTypeChange={id =>
          setValue('roleTypeId', id, {
            shouldDirty: true,
            shouldValidate: true,
          })
        }
        changes={categoryChanges}
        onChange={setCategoryChanges}
        error={errors.roleTypeId?.message}
      />

      {/* ── Timeline ── */}
      <Section icon={<CalendarDays size={14} />} title="Timeline">
        <div className="grid grid-cols-2 gap-4 items-end">
          <Field label="Start Date" error={errors.startDate?.message}>
            <Controller
              name="startDate"
              control={control}
              render={({ field }) => (
                <DatePickerField
                  value={field.value ?? ''}
                  onChange={field.onChange}
                />
              )}
            />
          </Field>

          <Field
            label="End Date"
            error={errors.endDate?.message}
            hint="Leave blank if ongoing"
          >
            <Controller
              name="endDate"
              control={control}
              render={({ field }) => (
                <DatePickerField
                  value={field.value ?? ''}
                  onChange={field.onChange}
                />
              )}
            />
          </Field>
        </div>
      </Section>

      {/* ── Notes ── */}
      <NotesSection register={register} error={errors.notes?.message} />

      <FormFooter
        submitting={isSubmitting}
        disabled={!isValid}
        submitLabel="Create Assignment"
        submittingLabel="Creating…"
        onCancel={onClose}
      />
    </form>
  );
}
