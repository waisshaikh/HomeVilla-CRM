export function Card({ children, className = '', padding = 'p-4' }) {
  return (
    <div
      className={`rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)] shadow-[var(--hv-shadow)] ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex items-start justify-between gap-4 mb-4 ${className}`}>
      <div>
        <h3 className="text-sm font-semibold text-[var(--hv-text)] tracking-tight">{title}</h3>
        {subtitle && <p className="text-xs text-[var(--hv-text-muted)] mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
