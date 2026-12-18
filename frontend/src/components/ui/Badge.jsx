import { STATUS_TONE, humanizeEnum } from '../../utils/formatters';

const TONE_CLASSES = {
  success: 'bg-emerald-500/12 text-emerald-500 border-emerald-500/25',
  warning: 'bg-amber-500/12 text-amber-500 border-amber-500/25',
  danger: 'bg-rose-500/12 text-rose-500 border-rose-500/25',
  accent: 'bg-[var(--hv-accent-soft)] text-[var(--hv-accent)] border-[var(--hv-accent)]/30',
  neutral: 'bg-[var(--hv-surface-subtle)] text-[var(--hv-text-muted)] border-[var(--hv-border)]',
};

export default function Badge({ children, status, tone, className = '' }) {
  const resolvedTone = tone || (status ? STATUS_TONE[status] : null) || 'neutral';
  const label = children ?? (status ? humanizeEnum(status) : '');

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${TONE_CLASSES[resolvedTone] || TONE_CLASSES.neutral} ${className}`}
    >
      {label}
    </span>
  );
}
