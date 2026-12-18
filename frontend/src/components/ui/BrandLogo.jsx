/**
 * Official Homevilla Realty logo component.
 * Preserves original aspect ratio, avoids duplicate brand wordmark text,
 * and ensures crisp legibility across both Light and Dark surfaces.
 */
export default function BrandLogo({
  size = 'md',
  compact = false,
  subtitle = '',
  className = '',
}) {
  const heightClass =
    size === 'sm'
      ? 'h-5'
      : size === 'lg'
        ? 'h-8'
        : 'h-6';

  return (
    <span className={`inline-flex items-center gap-2 shrink-0 ${className}`}>
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-white border border-[var(--hv-border)]/70 shadow-xs ${
          compact ? 'px-1.5 py-1 overflow-hidden max-w-[40px]' : 'px-2.5 py-1'
        }`}
      >
        <img
          src="/homevillalogo.png"
          alt="Homevilla Realty"
          className={`${heightClass} w-auto object-contain object-left block select-none`}
        />
      </span>
      {!compact && subtitle && (
        <span className="rounded-md border border-[var(--hv-border)] bg-[var(--hv-surface-subtle)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--hv-text-muted)]">
          {subtitle}
        </span>
      )}
    </span>
  );
}
