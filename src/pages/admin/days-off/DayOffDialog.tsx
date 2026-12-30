import { useState } from 'react';

import { SearchInput } from '@/components/shared/FilterControls';
import { Field } from '@/components/shared/form-layout';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePickerField } from '@/components/ui/date-picker-field';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { QK } from '@/hooks/queries';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { getApiError } from '@/lib/api-error';
import { saveDayOff } from '@/services/days-off.service';
import {
  DAY_OFF_LABELS,
  DAY_OFF_TYPES,
  type DayOffType,
  type IDayOff,
  type NamedRef,
} from '@/types/day-off';

/** Adds a day off, or edits the given one. Mount it per opening. */
export function DayOffDialog({
  dayOff,
  clients,
  vas,
  onClose,
}: {
  dayOff?: IDayOff;
  clients: NamedRef[];
  vas: NamedRef[];
  onClose: () => void;
}) {
  const [type, setType] = useState<DayOffType>(dayOff?.type ?? 'holiday');
  const [from, setFrom] = useState(dayOff?.from ?? '');
  const [to, setTo] = useState(dayOff?.to ?? '');
  const [vaId, setVaId] = useState(dayOff?.va?._id ?? '');
  const [everyClient, setEveryClient] = useState(!dayOff?.clients.length);
  const [chosen, setChosen] = useState(
    new Set(dayOff?.clients.map(c => c._id))
  );
  const [note, setNote] = useState(dayOff?.note ?? '');
  const [search, setSearch] = useState('');
  const [tried, setTried] = useState(false);

  const save = useApiMutation({
    mutationFn: saveDayOff,
    invalidate: [QK.daysOffAll, QK.dashboardStats],
    successMessage: dayOff ? 'Day off saved.' : 'Day off added.',
    errorMessage: err => getApiError(err, 'Failed to save. Please try again.'),
  });

  const isHoliday = type === 'holiday';
  const errors = {
    from: from ? undefined : 'Choose the first day',
    to: !to
      ? 'Choose the last day'
      : to < from
        ? 'Must be on or after the first day'
        : undefined,
    va: isHoliday || vaId ? undefined : 'Choose a VA',
    clients:
      !isHoliday || everyClient || chosen.size > 0
        ? undefined
        : 'Choose at least one client',
    note: note.trim() ? undefined : 'Note is required',
  };
  const shownError = (error?: string) => (tried ? error : undefined);

  const query = search.trim().toLowerCase();
  const shown = clients.filter(c => c.name.toLowerCase().includes(query));

  function toggle(id: string, on: boolean) {
    setChosen(before => {
      const next = new Set(before);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const saved = await save.run({
      id: dayOff?._id,
      type,
      from,
      to,
      note: note.trim(),
      ...(isHoliday
        ? { clientIds: everyClient ? [] : [...chosen] }
        : { candidateId: vaId }),
    });
    if (saved) onClose();
  }

  return (
    <Dialog open onOpenChange={o => !o && !save.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dayOff ? 'Edit day off' : 'Add day off'}</DialogTitle>
          <DialogDescription>
            No EOD is due and no reminder is sent on these days.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} noValidate className="min-w-0 space-y-4">
          {save.error && (
            <p className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {save.error}
            </p>
          )}

          <Field label="Type">
            <Select value={type} onValueChange={v => setType(v as DayOffType)}>
              <SelectTrigger aria-label="Type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DAY_OFF_TYPES.map(t => (
                  <SelectItem key={t} value={t}>
                    {DAY_OFF_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First day" error={shownError(errors.from)}>
              <DatePickerField
                ariaLabel="First day"
                value={from}
                onChange={day => {
                  setFrom(day);
                  // Most are a single day, so the last day follows.
                  if (!to || to < day || to === from) setTo(day);
                }}
              />
            </Field>
            <Field label="Last day" error={shownError(errors.to)}>
              <DatePickerField
                ariaLabel="Last day"
                value={to}
                onChange={setTo}
              />
            </Field>
          </div>

          {!isHoliday && (
            <Field label="VA" error={shownError(errors.va)}>
              <Select value={vaId} onValueChange={setVaId}>
                <SelectTrigger aria-label="VA">
                  <SelectValue placeholder="Select a VA" />
                </SelectTrigger>
                <SelectContent>
                  {vas.map(v => (
                    <SelectItem key={v._id} value={v._id}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}

          {isHoliday && (
            <label
              htmlFor="day-off-every-client"
              className="flex items-center gap-2 text-sm"
            >
              <Checkbox
                id="day-off-every-client"
                checked={everyClient}
                onCheckedChange={v => setEveryClient(v === true)}
              />
              For every client
            </label>
          )}

          {isHoliday && !everyClient && (
            <Field
              label={`Clients (${chosen.size} chosen)`}
              error={shownError(errors.clients)}
            >
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search clients…"
                label="Search clients"
                className="w-full"
              />
              <div className="max-h-52 overflow-y-auto rounded-md border border-border p-1">
                {shown.length === 0 ? (
                  <p className="px-2 py-3 text-sm text-muted-foreground">
                    No clients found.
                  </p>
                ) : (
                  shown.map(client => (
                    <label
                      key={client._id}
                      className="flex items-start gap-2 rounded px-2 py-1.5 text-sm hover:bg-white/[0.04]"
                    >
                      <Checkbox
                        className="mt-0.5"
                        checked={chosen.has(client._id)}
                        onCheckedChange={v => toggle(client._id, v === true)}
                      />
                      <span className="min-w-0 break-words">{client.name}</span>
                    </label>
                  ))
                )}
              </div>
            </Field>
          )}

          <Field label="Note" error={shownError(errors.note)}>
            <Input
              value={note}
              onChange={e => setNote(e.target.value)}
              maxLength={200}
              aria-label="Note"
              placeholder={
                isHoliday ? 'e.g. New Year’s Day' : 'e.g. Approved PTO'
              }
            />
          </Field>

          <DialogFooter className="gap-2 sm:space-x-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={save.isPending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={save.isPending}>
              {save.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
