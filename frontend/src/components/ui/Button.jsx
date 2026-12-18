export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hv-accent)] disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

  const variants = {
    primary:
      'bg-[var(--hv-accent)] text-white hover:bg-[var(--hv-accent-hover)] border border-transparent',
    secondary:
      'bg-[var(--hv-card)] text-[var(--hv-text)] border border-[var(--hv-border)] hover:bg-[var(--hv-surface-subtle)]',
    ghost:
      'bg-transparent text-[var(--hv-text-muted)] hover:text-[var(--hv-text)] hover:bg-[var(--hv-surface-subtle)] border border-transparent',
    danger:
      'bg-rose-600 text-white hover:bg-rose-700 border border-transparent',
    outlineAccent:
      'bg-[var(--hv-accent-soft)] text-[var(--hv-accent)] border border-[var(--hv-accent)]/30 hover:bg-[var(--hv-accent)]/20',
  };

  const sizes = {
    xs: 'h-7 px-2.5 text-xs',
    sm: 'h-8 px-3 text-xs',
    md: 'h-9 px-3.5 text-sm',
    lg: 'h-11 px-5 text-sm',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
