import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'Try adjusting your filters or create a new entry.',
  action = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--hv-border)] bg-[var(--hv-card)]/60 px-6 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--hv-border)] bg-[var(--hv-surface-subtle)] text-[var(--hv-text-muted)] mb-3">
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-sm font-medium text-[var(--hv-text)]">{title}</p>
      <p className="text-xs text-[var(--hv-text-muted)] max-w-sm mt-1">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
