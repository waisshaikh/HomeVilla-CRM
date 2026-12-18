const fieldClass =
  'w-full rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-3 py-2 text-sm text-[var(--hv-text)] placeholder:text-[var(--hv-text-muted)]/70 focus:outline-none focus:border-[var(--hv-accent)] focus:ring-1 focus:ring-[var(--hv-accent)] transition-colors';

export function Field({ label, required, error, hint, children, className = '' }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-xs font-medium text-[var(--hv-text)]">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-[11px] text-[var(--hv-text-muted)]">{hint}</p>}
      {error && <p className="text-[11px] text-rose-500">{error}</p>}
    </div>
  );
}

export function Input({ label, required, error, hint, className = '', ...props }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={className}>
      <input className={fieldClass} required={required} {...props} />
    </Field>
  );
}

export function Select({ label, required, error, hint, children, className = '', ...props }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={className}>
      <select className={fieldClass} required={required} {...props}>
        {children}
      </select>
    </Field>
  );
}

export function Textarea({ label, required, error, hint, className = '', rows = 3, ...props }) {
  return (
    <Field label={label} required={required} error={error} hint={hint} className={className}>
      <textarea rows={rows} className={fieldClass} required={required} {...props} />
    </Field>
  );
}
