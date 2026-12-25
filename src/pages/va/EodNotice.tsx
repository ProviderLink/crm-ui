import { InfoIcon } from 'lucide-react';

import { useEodContextQuery } from '@/hooks/queries';

/** "Central Time" for `America/Chicago`; the zone's own name if unknown. */
function zoneName(timezone: string): string {
  try {
    return (
      new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        timeZoneName: 'longGeneric',
      })
        .formatToParts(new Date())
        .find(p => p.type === 'timeZoneName')?.value ?? timezone
    );
  } catch {
    return timezone;
  }
}

const hourLabel = (hour: number) =>
  `${hour % 12 || 12}:00 ${hour < 12 ? 'AM' : 'PM'}`;

/**
 * The notice on Log Work and Submit EOD. Its wording is here only; the times
 * come from the server, so they always match what really happens.
 */
export function EodNotice() {
  const { data } = useEodContextQuery();
  if (!data) return null;
  const zone = zoneName(data.timezone);

  return (
    <div
      role="note"
      className="mb-4 flex items-start gap-2.5 rounded-lg border border-border bg-card px-4 py-3 text-sm"
    >
      <InfoIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="space-y-1">
        <p className="font-medium text-foreground">
          Log your work and submit one EOD every working day, before midnight{' '}
          {zone}.
        </p>
        <p className="text-muted-foreground">
          {data.reminderHour !== undefined &&
            `If your EOD is not in by ${hourLabel(data.reminderHour)} ${zone}, you get a reminder email. `}
          You can edit today’s EOD until midnight. No EOD is due on weekends,
          client holidays or approved leave.
        </p>
      </div>
    </div>
  );
}
