import { CheckCircle2, PencilIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

export function AlreadySubmittedCard({
  dateLabel,
  onEdit,
  onViewHistory,
}: {
  dateLabel: string;
  onEdit: () => void;
  onViewHistory: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border border-border bg-card p-10 text-center">
      <div className="flex size-12 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04]">
        <CheckCircle2 size={24} className="text-text-secondary" />
      </div>
      <div>
        <p className="text-base font-semibold text-foreground">
          EOD already submitted for {dateLabel}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          You're all done. If something needs fixing, you can edit it until the
          end of today, company time.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" size="sm" onClick={onViewHistory}>
          View EOD History
        </Button>
        <Button size="sm" onClick={onEdit}>
          <PencilIcon className="size-4" />
          Edit report
        </Button>
      </div>
    </div>
  );
}
